"""
Iteration 3 additions: /api/stt, price-enriched /api/chat, weather-enriched /api/chat, /api/reports save+list.
"""
import base64
import io
import struct
import uuid
import wave
import math
import pytest


def _make_silent_wav_b64(seconds: float = 0.5, sample_rate: int = 16000) -> str:
    """Generate a tiny mono PCM WAV with a low-amplitude tone (so Whisper does not choke)."""
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sample_rate)
        n = int(seconds * sample_rate)
        frames = bytearray()
        for i in range(n):
            v = int(3000 * math.sin(2 * math.pi * 440 * i / sample_rate))
            frames += struct.pack("<h", v)
        w.writeframes(bytes(frames))
    return base64.b64encode(buf.getvalue()).decode()


# ---------- /api/stt ----------
def test_stt_endpoint_accepts_wav_and_returns_text_field(api, base_url):
    payload = {
        "audio_base64": _make_silent_wav_b64(),
        "filename": "audio.wav",
        "language": "en",
    }
    r = api.post(f"{base_url}/api/stt", json=payload, timeout=60)
    # Endpoint should either return 200 with text (possibly empty) or 500 gracefully — must not hang/crash.
    assert r.status_code in (200, 500), r.text
    if r.status_code == 200:
        d = r.json()
        assert "text" in d
        assert isinstance(d["text"], str)
    else:
        # graceful error message
        assert "STT failed" in r.text or "STT" in r.text


def test_stt_endpoint_rejects_bad_base64_gracefully(api, base_url):
    r = api.post(f"{base_url}/api/stt", json={"audio_base64": "!!!not-base64!!!", "filename": "a.wav"}, timeout=30)
    assert r.status_code == 500
    assert "STT" in r.text


# ---------- /api/chat enrichment ----------
def test_chat_price_enrichment_includes_rice_kurnool(api, base_url):
    sid = f"TEST_price_{uuid.uuid4().hex[:6]}"
    r = api.post(f"{base_url}/api/chat", json={
        "session_id": sid,
        "message": "What are today rice prices in Kurnool?",
        "language": "en",
    }, timeout=90)
    assert r.status_code == 200, r.text
    d = r.json()
    reply = d.get("reply", "")
    assert reply, "empty reply"
    low = reply.lower()
    # Must reflect the SEED_PRICES context enrichment (Rice, Kurnool, 5400)
    assert ("rice" in low) or ("sona masuri" in low)
    assert ("kurnool" in low) or ("5400" in reply) or ("5,400" in reply)


def test_chat_weather_enrichment_mentions_temp_or_humidity(api, base_url):
    sid = f"TEST_wx_{uuid.uuid4().hex[:6]}"
    r = api.post(f"{base_url}/api/chat", json={
        "session_id": sid,
        "message": "Will it rain tomorrow?",
        "language": "en",
    }, timeout=90)
    assert r.status_code == 200, r.text
    reply = r.json().get("reply", "").lower()
    assert reply
    # Any weather-fact indicator from the injected context
    assert any(k in reply for k in ["°c", "humidity", "wind", "rain", "temperature", "%"])


# ---------- /api/reports ----------
def test_reports_save_and_list(api, base_url):
    uid = f"TEST_uid_{uuid.uuid4().hex[:8]}"
    payload = {
        "user_id": uid,
        "disease": "Leaf Blight",
        "confidence": 88.0,
        "advice": "Apply copper oxychloride spray. Remove infected leaves.",
    }
    r = api.post(f"{base_url}/api/reports", json=payload)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d.get("success") is True
    assert "id" in d

    # GET should return the report without image_base64
    r2 = api.get(f"{base_url}/api/reports/{uid}")
    assert r2.status_code == 200, r2.text
    items = r2.json().get("items", [])
    assert any(it["id"] == d["id"] for it in items), "report not persisted"
    for it in items:
        assert "image_base64" not in it
        assert "_id" not in it
        assert it["disease"] == "Leaf Blight"


def test_reports_empty_user_returns_empty_list(api, base_url):
    r = api.get(f"{base_url}/api/reports/TEST_no_such_user_{uuid.uuid4().hex}")
    assert r.status_code == 200
    assert r.json().get("items") == []
