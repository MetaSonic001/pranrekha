"""Edge TTS as a Pipecat TTSService (free, Indian voices: hi-IN-SwaraNeural, en-IN-NeerjaNeural, or-IN-SubhasiniNeural).

Edge streams MP3; we decode with PyAV to 24 kHz s16 mono and let the base class chunk/resample.
"""

from __future__ import annotations

import io
from collections.abc import AsyncGenerator, AsyncIterator
from dataclasses import dataclass

import av
import edge_tts
from loguru import logger
from pipecat.frames.frames import ErrorFrame, Frame
from pipecat.services.settings import TTSSettings
from pipecat.services.tts_service import TTSService

OUT_RATE = 24000


async def synthesize_mp3(text: str, voice: str, rate: str = "+8%") -> bytes:
    buf = bytearray()
    async for chunk in edge_tts.Communicate(text, voice, rate=rate).stream():
        if chunk["type"] == "audio":
            buf.extend(chunk["data"])
    return bytes(buf)


def mp3_to_pcm(mp3: bytes, rate: int = OUT_RATE) -> bytes:
    """Decode MP3 → signed 16-bit little-endian mono PCM at `rate`."""
    if not mp3:
        return b""
    out = bytearray()
    with av.open(io.BytesIO(mp3), format="mp3") as c:
        rs = av.AudioResampler(format="s16", layout="mono", rate=rate)
        for frame in c.decode(audio=0):
            for f in rs.resample(frame):
                out.extend(bytes(f.planes[0])[: f.samples * 2])
        for f in rs.resample(None):
            out.extend(bytes(f.planes[0])[: f.samples * 2])
    return bytes(out)


async def synthesize_pcm(text: str, voice: str) -> bytes:
    return mp3_to_pcm(await synthesize_mp3(text, voice))


async def stream_pcm(text: str, voice: str, rate: str = "+8%") -> AsyncIterator[bytes]:
    """Incremental MP3 → PCM: yields audio as soon as Edge sends the first frames (low time-to-first-audio)."""
    codec = av.CodecContext.create("mp3", "r")
    rs = av.AudioResampler(format="s16", layout="mono", rate=OUT_RATE)

    def decode(data: bytes | None) -> bytes:
        out = bytearray()
        for pkt in codec.parse(data) if data is not None else [None]:
            try:
                frames = codec.decode(pkt)
            except av.error.EOFError:
                frames = []
            for fr in frames:
                for f in rs.resample(fr):
                    out.extend(bytes(f.planes[0])[: f.samples * 2])
        return bytes(out)

    async for chunk in edge_tts.Communicate(text, voice, rate=rate).stream():
        if chunk["type"] == "audio" and chunk["data"]:
            pcm = decode(chunk["data"])
            if pcm:
                yield pcm
    tail = decode(None)
    for f in rs.resample(None):
        tail += bytes(f.planes[0])[: f.samples * 2]
    if tail:
        yield tail


@dataclass
class EdgeTTSSettings(TTSSettings):
    """Settings for EdgeTTSService (voice = Edge short name)."""


class EdgeTTSService(TTSService):
    Settings = EdgeTTSSettings
    _settings: Settings

    def __init__(self, *, voice: str = "hi-IN-SwaraNeural", **kwargs):
        s = self.Settings(model=None, voice=voice, language=None)
        super().__init__(push_start_frame=True, push_stop_frames=True, settings=s, sample_rate=OUT_RATE, **kwargs)

    def can_generate_metrics(self) -> bool:
        return True

    def set_voice_name(self, voice: str) -> None:
        self._settings.voice = voice

    async def run_tts(self, text: str, context_id: str) -> AsyncGenerator[Frame, None]:
        text = text.strip()
        if not text:
            return

        async def pcm_chunks() -> AsyncIterator[bytes]:
            async for pcm in stream_pcm(text, str(self._settings.voice)):
                yield pcm

        try:
            await self.start_tts_usage_metrics(text)
            async for frame in self._stream_audio_frames_from_iterator(pcm_chunks(), in_sample_rate=OUT_RATE, context_id=context_id):
                await self.stop_ttfb_metrics()
                yield frame
        except Exception as e:  # network blips must not kill the call
            logger.error(f"EdgeTTS error: {e}")
            yield ErrorFrame(error=f"TTS failed: {e}")
        finally:
            await self.stop_ttfb_metrics()
