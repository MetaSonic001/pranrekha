"""PranRekha real-time voice intake agent (Pipecat 1.19, SmallWebRTC).

Caller (web /sos or mobile WebView) ──WebRTC──▶ Silero VAD → Groq Whisper → Groq gpt-oss-20b → ClaimGuard → Edge TTS ──▶ caller

* The LLM only converses and extracts fields (tool: update_incident). Priority, dispatch and hospital choice
  are made by deterministic code in services/api; humans approve.
* ClaimGuard: the agent may never tell the caller "ambulance is coming" / "hospital is ready" until a
  confirming event exists (allowed_claims from the API). Unconfirmed sentences are replaced before TTS.
* Operator takeover: POST /takeover/{id} mutes the AI; operator text from the control room is spoken verbatim.
* Telephony later: swap SmallWebRTCTransport for FastAPIWebsocketTransport + Exotel/Twilio serializer.

Endpoints (port 7860): POST/PATCH /api/offer, POST /notify/{id}, POST /takeover/{id}, GET /health, GET /sessions
"""

from __future__ import annotations

import asyncio
import os
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import httpx
import uvicorn
from dotenv import load_dotenv
from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from pipecat.adapters.llm.schemas.function_schema import FunctionSchema
from pipecat.adapters.llm.schemas.tools_schema import ToolsSchema
from pipecat.audio.vad.silero import SileroVADAnalyzer
from pipecat.frames.frames import (
    EndFrame,
    Frame,
    LLMContextFrame,
    LLMFullResponseEndFrame,
    LLMMessagesAppendFrame,
    LLMTextFrame,
    TTSSpeakFrame,
)
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.worker import PipelineParams, PipelineWorker
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.aggregators.llm_response_universal import (
    LLMContextAggregatorPair,
    LLMUserAggregatorParams,
)
from pipecat.processors.frame_processor import FrameDirection, FrameProcessor
from pipecat.services.groq.llm import GroqLLMService
from pipecat.services.groq.stt import GroqSTTService
from pipecat.services.llm_service import FunctionCallParams
from pipecat.transcriptions.language import Language
from pipecat.transports.base_transport import TransportParams
from pipecat.transports.smallwebrtc.connection import SmallWebRTCConnection
from pipecat.transports.smallwebrtc.request_handler import (
    SmallWebRTCPatchRequest,
    SmallWebRTCRequest,
    SmallWebRTCRequestHandler,
)
from pipecat.transports.smallwebrtc.transport import SmallWebRTCTransport
from pipecat.workers.runner import WorkerRunner
from pydantic import BaseModel

from edge_tts_service import EdgeTTSService

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

API_URL = os.getenv("API_URL", "http://localhost:4000")
SERVICE_TOKEN = os.getenv("SERVICE_TOKEN", "")
WEB_ORIGINS = [o.strip() for o in os.getenv("WEB_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:8081").split(",") if o.strip()]
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL_FAST", "openai/gpt-oss-20b")
STT_MODEL = os.getenv("STT_MODEL", "whisper-large-v3-turbo")
VOICES = {
    "hi": os.getenv("TTS_VOICE_HI", "hi-IN-SwaraNeural"),
    "en": os.getenv("TTS_VOICE_EN", "en-IN-NeerjaNeural"),
    "or": os.getenv("TTS_VOICE_OR", "or-IN-SubhasiniNeural"),
}
PORT = int(os.getenv("VOICE_PORT", "7860"))

GREETING = {
    "hi": "प्राणरेखा इमरजेंसी लाइन। मैं आपकी मदद करूँगी। क्या आप सुरक्षित हैं? दुर्घटना ठीक कहाँ हुई है?",
    "en": "PranRekha emergency line. I am here to help. Are you safe? Where exactly is the crash?",
}
SAFE_PHRASE = {
    "hi": "हम मदद की व्यवस्था कर रहे हैं। पुष्टि होते ही मैं आपको बताऊँगी।",
    "en": "We are arranging help. I will tell you as soon as it is confirmed.",
}

SYSTEM_PROMPT = """You are PranRekha, a calm emergency call-taker for road crashes in Ganjam district, Odisha, India (works alongside 112 and 108).
Speak in the caller's language: {lang_name}. Hinglish is fine if the caller mixes. Use very short sentences (max 2 per turn). Ask ONE question at a time.

Intake order (skip what you already know): 1) exact location — highway/road, nearest village, landmark, direction of travel;
2) how many injured; 3) is the injured person conscious / responding; 4) breathing normally; 5) heavy bleeding;
6) trapped in vehicle; 7) fire, fuel leak or traffic danger; 8) vehicle type.

After EVERY new fact, call update_incident with only the fields you learned. Use "yes"/"no"/"unknown" values.
Give first-aid guidance briefly when relevant: do not move the neck or remove a helmet; press firmly on bleeding with cloth;
keep the person warm; move away from traffic; switch off the vehicle engine.

HARD RULES:
- NEVER say an ambulance is assigned, coming or arriving, or that a hospital is ready, unless get_status shows it
  (claims: ambulance_assigned, ambulance_on_scene, hospital_accepted). Instead say help is being arranged.
- You do not decide priority, which ambulance or which hospital. Trained humans do.
- If the caller asks for a human, is confused twice, or the situation is beyond you, call request_human.
- Never give medical diagnoses or drug advice. Never ask for money, Aadhaar, or insurance — treatment is cashless (PM-RAHAT).
- Status updates marked [CONFIRMED UPDATE] are true; you may repeat them.
Known so far: {known}"""

FIELD_PROPS: dict[str, Any] = {
    "location_text": {"type": "string", "description": "Location in caller's words: road/highway, village, landmark"},
    "highway": {"type": "string", "description": "e.g. NH-59, NH-16, SH-17"},
    "landmark": {"type": "string"},
    "direction": {"type": "string", "description": "Direction of travel, e.g. towards Berhampur"},
    "victims": {"type": "integer", "description": "Number of injured people"},
    "conscious": {"type": "string", "enum": ["yes", "no", "unknown"]},
    "breathing": {"type": "string", "enum": ["yes", "no", "unknown"]},
    "severe_bleeding": {"type": "string", "enum": ["yes", "no", "unknown"]},
    "trapped": {"type": "string", "enum": ["yes", "no", "unknown"]},
    "head_injury": {"type": "string", "enum": ["yes", "no", "unknown"]},
    "fire_hazard": {"type": "string", "enum": ["yes", "no", "unknown"]},
    "traffic_hazard": {"type": "string", "enum": ["yes", "no", "unknown"]},
    "vehicle_type": {"type": "string", "enum": ["two_wheeler", "car", "truck", "bus", "auto", "pedestrian", "other", "unknown"]},
    "caller_role": {"type": "string", "enum": ["victim", "bystander", "unknown"]},
    "caller_name": {"type": "string"},
    "injury_notes": {"type": "string", "description": "Short factual notes about injuries"},
}
TRI = {"conscious", "breathing", "severe_bleeding", "trapped", "head_injury", "fire_hazard", "traffic_hazard"}

# Mirrors packages/shared/src/claims.ts (ClaimGuard)
CLAIM_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("ambulance_assigned", re.compile(r"(ambulance|एम्बुलेंस|एंबुलेंस).{0,40}(on the way|coming|assigned|dispatched|sent|रास्ते|आ रही|भेज दी|भेजी)", re.I)),
    ("hospital_accepted", re.compile(r"(hospital|अस्पताल).{0,40}(accepted|ready|confirmed|तैयार|स्वीकार)", re.I)),
    ("ambulance_on_scene", re.compile(r"(ambulance|एम्बुलेंस).{0,30}(arrived|reached|पहुँच|पहुंच)", re.I)),
]


def unconfirmed_claims(text: str, allowed: set[str]) -> list[str]:
    return [k for k, rx in CLAIM_PATTERNS if rx.search(text) and k not in allowed]


def fields_from_args(a: dict[str, Any]) -> dict[str, Any]:
    """Tool args (flat) → IncidentFields (nested location), dropping junk."""
    f: dict[str, Any] = {}
    loc = {k: a[k] for k in ("highway", "landmark", "direction") if a.get(k)}
    if a.get("location_text"):
        loc["text"] = str(a["location_text"])[:500]
    if loc:
        f["location"] = loc
    for k, v in a.items():
        if k in TRI and v in ("yes", "no", "unknown"):
            f[k] = v
        elif k == "victims":
            try:
                f[k] = max(0, min(100, int(v)))
            except (TypeError, ValueError):
                pass
        elif k in ("vehicle_type", "caller_role", "caller_name", "injury_notes") and v:
            f[k] = str(v)[:500]
    return f


@dataclass
class Session:
    incident_id: str
    lang: str
    worker: PipelineWorker | None = None
    context: LLMContext | None = None
    takeover: bool = False
    allowed: set[str] = field(default_factory=set)
    known: dict[str, Any] = field(default_factory=dict)
    started: float = field(default_factory=time.time)
    turns: int = 0


SESSIONS: dict[str, Session] = {}
http = httpx.AsyncClient(
    base_url=API_URL, timeout=8, headers={"authorization": f"Bearer {SERVICE_TOKEN}"} if SERVICE_TOKEN else {}
)


async def api(method: str, path: str, json: Any = None) -> dict[str, Any] | None:
    try:
        r = await http.request(method, path, json=json)
        return r.json()
    except Exception as e:
        logger.warning(f"API {method} {path} failed: {e}")
        return None


async def post_transcript(s: Session, speaker: str, text: str) -> None:
    if text.strip():
        await api("POST", f"/incidents/{s.incident_id}/transcript", {"speaker": speaker, "text": text.strip()[:2000]})


async def voice_event(s: Session, type_: str, message: str) -> None:
    await api("POST", f"/incidents/{s.incident_id}/voice-event", {"type": type_, "message": message})


async def refresh_claims(s: Session) -> set[str]:
    j = await api("GET", f"/incidents/{s.incident_id}")
    if j and j.get("ok"):
        s.allowed = set(j["data"].get("allowed_claims", []))
    return s.allowed


class TakeoverGate(FrameProcessor):
    """Blocks AI inference while a human operator has taken over the call."""

    def __init__(self, s: Session):
        super().__init__()
        self.s = s

    async def process_frame(self, frame: Frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if isinstance(frame, LLMContextFrame) and self.s.takeover:
            return
        await self.push_frame(frame, direction)


class ClaimGuard(FrameProcessor):
    """Buffers LLM text to sentence boundaries and replaces unconfirmed status claims before TTS."""

    END = re.compile(r"[.!?।\n]")

    def __init__(self, s: Session):
        super().__init__()
        self.s = s
        self.buf = ""

    async def _flush(self, direction: FrameDirection):
        text, self.buf = self.buf, ""
        if not text.strip():
            if text:
                await self.push_frame(LLMTextFrame(text=text), direction)
            return
        bad = unconfirmed_claims(text, self.s.allowed)
        if bad:
            logger.warning(f"ClaimGuard blocked {bad}: {text!r}")
            asyncio.create_task(voice_event(self.s, "voice.claim_blocked", f"Claim guard blocked unconfirmed promise ({', '.join(bad)}): “{text.strip()[:120]}”"))
            text = " " + SAFE_PHRASE.get(self.s.lang, SAFE_PHRASE["en"]) + " "
        await self.push_frame(LLMTextFrame(text=text), direction)

    async def process_frame(self, frame: Frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if isinstance(frame, LLMTextFrame):
            self.buf += frame.text
            m = None
            for m in self.END.finditer(self.buf):
                pass
            if m:
                head, self.buf = self.buf[: m.end()], self.buf[m.end() :]
                rest = self.buf
                self.buf = head
                await self._flush(direction)
                self.buf = rest
            return
        if isinstance(frame, LLMFullResponseEndFrame):
            await self._flush(direction)
        await self.push_frame(frame, direction)


def build_tools(s: Session, llm: GroqLLMService) -> ToolsSchema:
    async def update_incident(p: FunctionCallParams):
        fields = fields_from_args(dict(p.arguments or {}))
        s.known.update({k: v for k, v in fields.items() if k != "location"})
        if "location" in fields:
            s.known["location"] = {**s.known.get("location", {}), **fields["location"]}
        j = await api("PUT", f"/incidents/{s.incident_id}", {"channel": "voice", "fields": fields})
        await p.result_callback({"saved": bool(j and j.get("ok")), "fields": list(fields)})

    async def request_human(p: FunctionCallParams):
        reason = str((p.arguments or {}).get("reason", "Agent requested human"))[:200]
        await api("POST", f"/incidents/{s.incident_id}/escalate", {"reason": reason})
        await p.result_callback({"ok": True, "tell_caller": "A trained operator is being connected and is listening now."})

    async def get_status(p: FunctionCallParams):
        allowed = await refresh_claims(s)
        await p.result_callback({"confirmed": sorted(allowed), "note": "Only mention what is listed in confirmed."})

    llm.register_function("update_incident", update_incident)
    llm.register_function("request_human", request_human)
    llm.register_function("get_status", get_status)
    return ToolsSchema(
        standard_tools=[
            FunctionSchema("update_incident", "Save facts learned from the caller to the incident record.", FIELD_PROPS, []),
            FunctionSchema("request_human", "Bring a human operator into the call.", {"reason": {"type": "string"}}, ["reason"]),
            FunctionSchema("get_status", "Get confirmed status (ambulance assigned / on scene, hospital accepted).", {}, []),
        ]
    )


async def run_session(conn: SmallWebRTCConnection, body: dict[str, Any]) -> None:
    incident_id = str(body.get("incident_id") or "")
    lang = "en" if str(body.get("language", "hi")).startswith("en") else "hi"
    if len(incident_id) != 26:
        logger.error("call without valid incident_id")
        return
    s = Session(incident_id=incident_id, lang=lang)
    old = SESSIONS.get(incident_id)
    if old and old.worker:
        await old.worker.cancel(reason="replaced by new call")
    SESSIONS[incident_id] = s

    j = await api("GET", f"/incidents/{incident_id}")
    if j and j.get("ok"):
        inc = j["data"]["incident"]
        s.known = {k: v for k, v in (inc.get("fields") or {}).items() if k in FIELD_PROPS or k == "location"}
        s.allowed = set(j["data"].get("allowed_claims", []))
        s.takeover = bool(inc.get("human_takeover"))

    transport = SmallWebRTCTransport(
        webrtc_connection=conn,
        params=TransportParams(audio_in_enabled=True, audio_out_enabled=True),
    )
    stt = GroqSTTService(api_key=GROQ_API_KEY, settings=GroqSTTService.Settings(model=STT_MODEL, language=Language.HI if lang == "hi" else Language.EN))
    llm = GroqLLMService(api_key=GROQ_API_KEY, settings=GroqLLMService.Settings(model=LLM_MODEL, reasoning_effort="low", temperature=0.3))
    tts = EdgeTTSService(voice=VOICES[lang])

    lang_name = "Hindi (Devanagari script)" if lang == "hi" else "Indian English"
    context = LLMContext(
        messages=[{"role": "system", "content": SYSTEM_PROMPT.format(lang_name=lang_name, known=s.known or "nothing yet")}],
        tools=build_tools(s, llm),
    )
    s.context = context
    aggs = LLMContextAggregatorPair(context, user_params=LLMUserAggregatorParams(vad_analyzer=SileroVADAnalyzer()))

    pipeline = Pipeline([transport.input(), stt, aggs.user(), TakeoverGate(s), llm, ClaimGuard(s), tts, transport.output(), aggs.assistant()])
    worker = PipelineWorker(pipeline, params=PipelineParams(enable_metrics=True), idle_timeout_secs=600)
    s.worker = worker

    @aggs.user().event_handler("on_user_turn_stopped")
    async def _on_user(_agg, _strategy, message):
        s.turns += 1
        if message and message.content:
            await post_transcript(s, "caller", message.content)

    @aggs.assistant().event_handler("on_assistant_turn_stopped")
    async def _on_bot(_agg, message):
        if message and message.content and not s.takeover:
            await post_transcript(s, "agent", message.content)

    @transport.event_handler("on_client_connected")
    async def _connected(_t, _c):
        logger.info(f"caller connected {incident_id} ({lang})")
        await voice_event(s, "voice.connected", f"Caller connected to AI voice agent ({'Hindi' if lang == 'hi' else 'English'})")
        greet = GREETING[lang]
        await worker.queue_frames([TTSSpeakFrame(greet, append_to_context=True)])
        await post_transcript(s, "agent", greet)

    @transport.event_handler("on_client_disconnected")
    async def _disconnected(_t, _c):
        logger.info(f"caller disconnected {incident_id}")
        await voice_event(s, "voice.disconnected", f"Call ended after {int(time.time() - s.started)}s, {s.turns} caller turns")
        await worker.cancel(reason="client disconnected")

    runner = WorkerRunner(handle_sigint=False)
    try:
        await runner.run(worker)
    finally:
        if SESSIONS.get(incident_id) is s:
            SESSIONS.pop(incident_id, None)


# ---------------------------------------------------------------- HTTP
app = FastAPI(title="PranRekha voice agent")
app.add_middleware(CORSMiddleware, allow_origins=WEB_ORIGINS, allow_methods=["GET", "POST", "PATCH"], allow_headers=["content-type"])


def require_service(request: Request) -> None:
    """Control endpoints (notify / takeover / hangup / sessions) are API-to-bot only."""
    if not SERVICE_TOKEN:
        return  # local dev without a token
    import hmac

    got = request.headers.get("authorization", "")
    if not hmac.compare_digest(got, f"Bearer {SERVICE_TOKEN}"):
        raise HTTPException(status_code=401, detail="service token required")
webrtc = SmallWebRTCRequestHandler()


@app.get("/health")
async def health():
    return {"ok": True, "groq": bool(GROQ_API_KEY), "sessions": len(SESSIONS), "voices": VOICES, "model": LLM_MODEL}


@app.get("/sessions", dependencies=[Depends(require_service)])
async def sessions():
    return {k: {"lang": v.lang, "takeover": v.takeover, "turns": v.turns, "allowed": sorted(v.allowed)} for k, v in SESSIONS.items()}


def offer_body(raw: dict[str, Any], query: dict[str, str]) -> dict[str, Any]:
    """The JS client sends requestData (camelCase); Python clients send request_data; the web also puts it on the query."""
    data = raw.get("request_data") or raw.get("requestData") or {}
    body = dict(data) if isinstance(data, dict) else {}
    for k in ("incident_id", "language"):
        if not body.get(k) and query.get(k):
            body[k] = query[k]
    return body


@app.post("/api/offer")
async def offer(request: Request, bg: BackgroundTasks):
    raw = await request.json()
    body = offer_body(raw, dict(request.query_params))
    req = SmallWebRTCRequest(sdp=raw["sdp"], type=raw["type"], pc_id=raw.get("pc_id") or raw.get("pcId"), restart_pc=raw.get("restart_pc") or raw.get("restartPc"), request_data=body)

    async def on_conn(conn: SmallWebRTCConnection):
        bg.add_task(run_session, conn, body)

    return await webrtc.handle_web_request(request=req, webrtc_connection_callback=on_conn)


@app.patch("/api/offer")
async def ice(req: SmallWebRTCPatchRequest):
    await webrtc.handle_patch_request(req)
    return {"status": "success"}


class Notify(BaseModel):
    event: str
    say: str | None = None
    say_en: str | None = None
    say_hi: str | None = None


@app.post("/notify/{incident_id}", dependencies=[Depends(require_service)])
async def notify(incident_id: str, n: Notify):
    s = SESSIONS.get(incident_id)
    if not s or not s.worker:
        return {"delivered": False}
    if n.event == "operator.message" and n.say:
        await s.worker.queue_frames([TTSSpeakFrame(n.say, append_to_context=True)])
        return {"delivered": True}
    await refresh_claims(s)
    text = (n.say_hi if s.lang == "hi" else n.say_en) or n.say_en or ""
    if not text:
        return {"delivered": False}
    await s.worker.queue_frames(
        [
            LLMMessagesAppendFrame([{"role": "system", "content": f"[CONFIRMED UPDATE] {text}"}], run_llm=False),
            TTSSpeakFrame(text, append_to_context=True),
        ]
    )
    await post_transcript(s, "agent", text)
    return {"delivered": True}


class Takeover(BaseModel):
    active: bool
    operator: str = "operator"


@app.post("/takeover/{incident_id}", dependencies=[Depends(require_service)])
async def takeover(incident_id: str, t: Takeover):
    s = SESSIONS.get(incident_id)
    if not s or not s.worker:
        return {"delivered": False}
    s.takeover = t.active
    msg = (
        ("एक प्रशिक्षित ऑपरेटर अब आपसे बात कर रहे हैं।" if s.lang == "hi" else "A trained operator is now with you.")
        if t.active
        else ("मैं फिर से आपके साथ हूँ।" if s.lang == "hi" else "I am back with you.")
    )
    await s.worker.queue_frames([TTSSpeakFrame(msg, append_to_context=True)])
    return {"delivered": True}


@app.post("/hangup/{incident_id}", dependencies=[Depends(require_service)])
async def hangup(incident_id: str):
    s = SESSIONS.get(incident_id)
    if s and s.worker:
        await s.worker.queue_frames([EndFrame()])
        return {"ok": True}
    return {"ok": False}


if __name__ == "__main__":
    if not GROQ_API_KEY:
        logger.warning("GROQ_API_KEY is empty — calls will connect but STT/LLM will fail. Web /sos falls back to tap mode.")
    uvicorn.run(app, host="0.0.0.0", port=PORT)
