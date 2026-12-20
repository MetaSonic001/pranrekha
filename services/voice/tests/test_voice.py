import asyncio
import time

import pytest

import bot
from edge_tts_service import stream_pcm


def test_claim_guard_blocks_unconfirmed():
    assert bot.unconfirmed_claims("Ambulance is on the way to you.", set()) == ["ambulance_assigned"]
    assert bot.unconfirmed_claims("एम्बुलेंस रास्ते में है", set()) == ["ambulance_assigned"]
    assert bot.unconfirmed_claims("Ambulance is on the way.", {"ambulance_assigned"}) == []
    assert bot.unconfirmed_claims("Is the person breathing?", set()) == []
    assert bot.unconfirmed_claims("The hospital is ready for you", set()) == ["hospital_accepted"]


def test_fields_from_tool_args():
    f = bot.fields_from_args({"location_text": "NH-59 near Gangapur", "highway": "NH-59", "victims": "2", "conscious": "no", "breathing": "maybe", "x": 1})
    assert f == {"location": {"highway": "NH-59", "text": "NH-59 near Gangapur"}, "victims": 2, "conscious": "no"}


@pytest.mark.network
@pytest.mark.parametrize("voice,text", [("hi-IN-SwaraNeural", "क्या घायल व्यक्ति सांस ले रहा है?"), ("en-IN-NeerjaNeural", "Is the injured person breathing?")])
def test_edge_tts_streams_pcm(voice, text):
    async def run():
        t0 = time.time()
        first = None
        total = 0
        async for c in stream_pcm(text, voice):
            first = first or time.time() - t0
            total += len(c)
        return first, total

    first, total = asyncio.run(run())
    assert total > 24000 * 2 * 0.8  # > 0.8 s of 24 kHz s16 audio
    assert first < 3.0
    print(f"{voice}: first audio {first:.2f}s, {total / 48000:.1f}s audio")


def test_offer_body_accepts_js_and_python_shapes():
    assert bot.offer_body({"requestData": {"incident_id": "A" * 26, "language": "en"}}, {}) == {"incident_id": "A" * 26, "language": "en"}
    assert bot.offer_body({"request_data": {"incident_id": "B" * 26}}, {"language": "hi"}) == {"incident_id": "B" * 26, "language": "hi"}
    assert bot.offer_body({}, {"incident_id": "C" * 26, "language": "hi"}) == {"incident_id": "C" * 26, "language": "hi"}
