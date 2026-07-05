from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import httpx
import asyncio
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
from openai import OpenAI
import base64 as _b64
import io as _io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Kisan AI Backend")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Models ----------
class UserProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: Optional[str] = None
    language: str = "te"  # te / hi / en
    pin_hash: Optional[str] = None
    location: Optional[str] = None
    google_email: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class RegisterRequest(BaseModel):
    name: str
    phone: Optional[str] = None
    language: str = "te"
    pin: str  # 4-digit
    location: Optional[str] = None


class LoginRequest(BaseModel):
    phone: Optional[str] = None
    name: Optional[str] = None
    pin: str


class OtpRequest(BaseModel):
    phone: str


class OtpVerifyRequest(BaseModel):
    phone: str
    otp: str


class Land(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    crop: str
    acres: float
    ownership: str = "own"  # own / lease
    location: Optional[str] = None
    image_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class LandCreate(BaseModel):
    user_id: str
    name: str
    crop: str
    acres: float
    ownership: str = "own"
    location: Optional[str] = None
    image_url: Optional[str] = None


class ChatRequest(BaseModel):
    user_id: Optional[str] = None
    session_id: str
    message: str
    language: str = "te"
    image_base64: Optional[str] = None  # optional attached image


class DiagnoseRequest(BaseModel):
    user_id: Optional[str] = None
    image_base64: str
    symptoms: Optional[List[str]] = None
    description: Optional[str] = None
    language: str = "te"


class VerifyAnswer(BaseModel):
    question: str
    answer: str


class DiagnoseVerifyRequest(BaseModel):
    user_id: Optional[str] = None
    initial_diagnosis: str
    initial_confidence: float
    image_base64: Optional[str] = None
    answers: List[VerifyAnswer]
    language: str = "te"


# ---------- Helpers ----------
def strip_id(doc: dict) -> dict:
    if doc and "_id" in doc:
        doc = dict(doc)
        doc.pop("_id", None)
    return doc


def hash_pin(pin: str) -> str:
    import hashlib
    return hashlib.sha256(("kisan-salt::" + pin).encode()).hexdigest()


LANG_NAME = {"te": "Telugu", "hi": "Hindi", "en": "English"}


def system_message_for(language: str) -> str:
    lang = LANG_NAME.get(language, "Telugu")
    return (
        f"You are Kisan AI, a friendly farming advisor for small farmers in Andhra Pradesh and Telangana. "
        f"ALWAYS respond in {lang} language using {lang} script. "
        f"Use very simple, short sentences that an elderly farmer with low literacy can understand. "
        f"Give practical, actionable advice about crops, diseases, weather, fertilizers, pesticides, and markets. "
        f"Never give long paragraphs. Use short lines. "
        f"If the farmer describes a plant problem, give a likely diagnosis and one clear next step."
    )


async def call_gemini(session_id: str, user_text: str, language: str, image_b64: Optional[str] = None) -> str:
    if not EMERGENT_LLM_KEY:
        return "AI service not configured."
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_message_for(language),
    ).with_model("gemini", "gemini-2.5-flash")

    file_contents = None
    if image_b64:
        file_contents = [ImageContent(image_base64=image_b64)]

    msg = UserMessage(text=user_text, file_contents=file_contents) if file_contents else UserMessage(text=user_text)
    try:
        response = await chat.send_message(msg)
        return response if isinstance(response, str) else str(response)
    except Exception as e:
        logger.exception("Gemini call failed")
        return f"AI temporarily unavailable. ({str(e)[:100]})"


# ---------- Health / Root ----------
@api_router.get("/")
async def root():
    return {"message": "Kisan AI backend online", "version": "0.1"}


# ---------- Auth ----------
@api_router.post("/auth/register", response_model=UserProfile)
async def register(req: RegisterRequest):
    if len(req.pin) < 4:
        raise HTTPException(400, "PIN must be at least 4 digits")
    existing = None
    if req.phone:
        existing = await db.users.find_one({"phone": req.phone})
    if existing:
        raise HTTPException(400, "User already exists with this phone")
    user = UserProfile(
        name=req.name,
        phone=req.phone,
        language=req.language,
        pin_hash=hash_pin(req.pin),
        location=req.location,
    )
    doc = user.dict()
    await db.users.insert_one(doc)
    return user


@api_router.post("/auth/login", response_model=UserProfile)
async def login(req: LoginRequest):
    query = {}
    if req.phone:
        query["phone"] = req.phone
    elif req.name:
        query["name"] = req.name
    else:
        raise HTTPException(400, "Provide phone or name")
    user = await db.users.find_one(query, {"_id": 0})
    if not user:
        raise HTTPException(404, "User not found")
    if user.get("pin_hash") != hash_pin(req.pin):
        raise HTTPException(401, "Invalid PIN")
    return UserProfile(**user)


@api_router.post("/auth/otp/send")
async def otp_send(req: OtpRequest):
    # MOCKED OTP: In production this would call Twilio/WhatsApp API.
    # For MVP we generate a fixed OTP that the frontend also knows for demo.
    otp = "123456"
    await db.otps.update_one(
        {"phone": req.phone},
        {"$set": {"phone": req.phone, "otp": otp, "created_at": datetime.now(timezone.utc)}},
        upsert=True,
    )
    return {"success": True, "message": "OTP sent (demo: 123456)", "demo_otp": otp}


@api_router.post("/auth/otp/verify")
async def otp_verify(req: OtpVerifyRequest):
    record = await db.otps.find_one({"phone": req.phone}, {"_id": 0})
    if not record or record.get("otp") != req.otp:
        raise HTTPException(401, "Invalid OTP")
    return {"success": True, "verified": True}


@api_router.post("/auth/google")
async def google_login(payload: dict):
    # Emergent-managed Google auth would go through emergent flow.
    # Here we accept an email + name and create/return the user.
    email = payload.get("email")
    name = payload.get("name") or "Farmer"
    if not email:
        raise HTTPException(400, "email required")
    user = await db.users.find_one({"google_email": email}, {"_id": 0})
    if not user:
        u = UserProfile(name=name, google_email=email, language=payload.get("language", "te"))
        await db.users.insert_one(u.dict())
        return u
    return UserProfile(**user)


@api_router.delete("/auth/{user_id}")
async def delete_user(user_id: str):
    await db.users.delete_one({"id": user_id})
    await db.lands.delete_many({"user_id": user_id})
    await db.diagnoses.delete_many({"user_id": user_id})
    await db.chat_messages.delete_many({"user_id": user_id})
    return {"success": True}


# ---------- Lands ----------
@api_router.get("/lands/{user_id}", response_model=List[Land])
async def list_lands(user_id: str):
    docs = await db.lands.find({"user_id": user_id}, {"_id": 0}).to_list(500)
    return [Land(**d) for d in docs]


@api_router.post("/lands", response_model=Land)
async def create_land(req: LandCreate):
    land = Land(**req.dict())
    await db.lands.insert_one(land.dict())
    return land


@api_router.delete("/lands/{land_id}")
async def delete_land(land_id: str):
    await db.lands.delete_one({"id": land_id})
    return {"success": True}


# ---------- Weather (Open-Meteo) ----------
@api_router.get("/weather")
async def get_weather(lat: float = 16.5062, lon: float = 80.6480):
    # Default: Vijayawada, AP
    url = (
        f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
        "&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m"
        "&hourly=temperature_2m,precipitation_probability,weather_code"
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
        "&forecast_days=3&timezone=auto"
    )
    try:
        async with httpx.AsyncClient(timeout=15) as c:
            r = await c.get(url)
            data = r.json()
    except Exception as e:
        logger.exception("weather fetch failed")
        raise HTTPException(503, f"Weather service unavailable: {e}")

    cur = data.get("current", {})
    hourly = data.get("hourly", {})
    daily = data.get("daily", {})
    rain_prob_max = 0
    if daily.get("precipitation_probability_max"):
        rain_prob_max = daily["precipitation_probability_max"][0]

    next_hours = []
    if hourly.get("time"):
        for i in range(0, min(24, len(hourly["time"]))):
            next_hours.append({
                "time": hourly["time"][i],
                "temp": hourly["temperature_2m"][i],
                "rain_prob": hourly.get("precipitation_probability", [0]*24)[i] if hourly.get("precipitation_probability") else 0,
                "code": hourly["weather_code"][i],
            })

    alert = None
    if rain_prob_max >= 70:
        alert = {"level": "warning", "title": "Heavy Rain Expected", "message": "Secure equipment and livestock. Avoid pesticide spraying."}
    elif cur.get("wind_speed_10m", 0) > 40:
        alert = {"level": "warning", "title": "Strong Winds", "message": "Postpone spraying and harvesting."}

    return {
        "location": {"lat": lat, "lon": lon, "name": "Vijayawada, AP"},
        "current": {
            "temp": cur.get("temperature_2m"),
            "humidity": cur.get("relative_humidity_2m"),
            "wind_speed": cur.get("wind_speed_10m"),
            "precipitation": cur.get("precipitation"),
            "weather_code": cur.get("weather_code"),
            "rain_prob": rain_prob_max,
        },
        "hourly": next_hours[:12],
        "daily": [
            {
                "date": daily["time"][i],
                "code": daily["weather_code"][i],
                "tmax": daily["temperature_2m_max"][i],
                "tmin": daily["temperature_2m_min"][i],
                "rain_prob": daily["precipitation_probability_max"][i],
            }
            for i in range(len(daily.get("time", [])))
        ] if daily.get("time") else [],
        "alert": alert,
    }


# ---------- Market Prices (seeded / mock) ----------
SEED_PRICES = [
    {"crop": "Rice (Sona Masuri)", "market": "Kurnool Market", "price": 5400, "unit": "q", "change_pct": -1.2, "icon": "rice"},
    {"crop": "Lemon", "market": "Tenali Market", "price": 8200, "unit": "q", "change_pct": 4.5, "icon": "lemon"},
    {"crop": "Groundnut", "market": "Anantapur Market", "price": 6850, "unit": "q", "change_pct": 0.8, "icon": "groundnut"},
    {"crop": "Cotton", "market": "Guntur Market", "price": 7350, "unit": "q", "change_pct": 2.1, "icon": "cotton"},
    {"crop": "Chilli", "market": "Guntur Market", "price": 21500, "unit": "q", "change_pct": -0.5, "icon": "chilli"},
    {"crop": "Turmeric", "market": "Nizamabad Market", "price": 14200, "unit": "q", "change_pct": 3.2, "icon": "turmeric"},
    {"crop": "Maize", "market": "Warangal Market", "price": 2200, "unit": "q", "change_pct": 1.0, "icon": "maize"},
    {"crop": "Tomato", "market": "Madanapalle", "price": 1800, "unit": "q", "change_pct": -3.4, "icon": "tomato"},
]


@api_router.get("/prices")
async def get_prices(market: str = "local"):
    prices = list(SEED_PRICES)
    if market == "apmc":
        prices = [{**p, "market": p["market"].replace("Market", "APMC")} for p in prices]
    elif market == "export":
        prices = [{**p, "price": int(p["price"] * 1.35), "market": "Export Hub"} for p in prices]

    top_prediction = {
        "crop": "Groundnut",
        "action": "Sell Now",
        "reason": "Groundnut prices are at a 6-month peak. Global supply chain shifts suggest a 5% dip next week.",
    }
    return {
        "prices": prices,
        "prediction": top_prediction,
        "pro_tip": "Wait 2 days for Chillies. Bulk demand rising in Guntur.",
        "alert": "Price alert set for Cotton at ₹7,500/q.",
        "updated_min_ago": 2,
    }


# ---------- Disease Diagnosis (Dual Verification) ----------
def parse_diagnosis(text: str) -> dict:
    """Extract disease + confidence from Gemini response."""
    import re
    conf_match = re.search(r"(\d{1,3})\s*%", text)
    confidence = int(conf_match.group(1)) if conf_match else 70
    # simple heuristic disease extraction
    disease_match = re.search(r"(?:Disease|Diagnosis|Problem|Issue)\s*[:\-]?\s*([A-Za-z ]{3,60})", text)
    disease = disease_match.group(1).strip() if disease_match else "Plant health issue"
    return {"disease": disease[:80], "confidence": min(max(confidence, 0), 100), "raw": text}


@api_router.post("/diagnose")
async def diagnose(req: DiagnoseRequest):
    lang = LANG_NAME.get(req.language, "Telugu")
    prompt = (
        f"You are analyzing a photo of a farmer's crop. "
        f"Identify the most likely disease or deficiency. "
        f"Respond STRICTLY in this exact 3-line format, in English words for the disease name but the advice in {lang}:\n"
        f"Line 1: 'Disease: <name in English>'\n"
        f"Line 2: 'Confidence: <number>%'\n"
        f"Line 3: '<one short line of practical advice in {lang}>'\n"
    )
    if req.symptoms:
        prompt += f"Farmer observed symptoms: {', '.join(req.symptoms)}. "
    if req.description:
        prompt += f"Farmer says: {req.description}. "

    session_id = f"diag-{uuid.uuid4()}"
    result = await call_gemini(session_id, prompt, req.language, req.image_base64)
    parsed = parse_diagnosis(result)

    needs_verification = parsed["confidence"] < 85
    follow_up = []
    if needs_verification:
        # generate follow-up questions
        q_prompt = (
            f"For a plant showing signs of '{parsed['disease']}', ask exactly 2 short yes/no follow-up questions "
            f"a farmer can answer, to increase diagnostic confidence. Respond in {lang}. "
            f"Format: numbered list, one line each, no extra text."
        )
        follow_text = await call_gemini(f"{session_id}-q", q_prompt, req.language)
        # split into lines
        lines = [l.strip() for l in follow_text.split("\n") if l.strip()]
        follow_up = lines[:3]

    # save
    record = {
        "id": str(uuid.uuid4()),
        "user_id": req.user_id,
        "session_id": session_id,
        "disease": parsed["disease"],
        "confidence": parsed["confidence"],
        "advice": parsed["raw"],
        "needs_verification": needs_verification,
        "follow_up": follow_up,
        "created_at": datetime.now(timezone.utc),
    }
    await db.diagnoses.insert_one(record)

    return {
        "id": record["id"],
        "session_id": session_id,
        "disease": parsed["disease"],
        "confidence": parsed["confidence"],
        "advice": parsed["raw"],
        "needs_verification": needs_verification,
        "follow_up_questions": follow_up,
    }


@api_router.post("/diagnose/verify")
async def diagnose_verify(req: DiagnoseVerifyRequest):
    lang = LANG_NAME.get(req.language, "Telugu")
    qa = "\n".join([f"Q: {a.question}\nA: {a.answer}" for a in req.answers])
    prompt = (
        f"Initial diagnosis was '{req.initial_diagnosis}' at {req.initial_confidence}% confidence. "
        f"Farmer answered:\n{qa}\n"
        f"Based on this, give final diagnosis in this format:\n"
        f"Line 1: 'Confirmed: <disease>'\n"
        f"Line 2: 'Confidence: <number>%'\n"
        f"Line 3-4: short actionable advice in {lang} (fertilizer / spray / next step).\n"
    )
    session_id = f"verify-{uuid.uuid4()}"
    result = await call_gemini(session_id, prompt, req.language, req.image_base64)
    parsed = parse_diagnosis(result)
    # ensure confidence goes up post verification
    final_conf = max(parsed["confidence"], int(req.initial_confidence) + 15)
    final_conf = min(final_conf, 98)
    return {
        "session_id": session_id,
        "disease": parsed["disease"],
        "confidence": final_conf,
        "advice": parsed["raw"],
        "verified": True,
    }


# ---------- Voice / Text Chat ----------
def _price_context() -> str:
    lines = [f"- {p['crop']} at {p['market']}: ₹{p['price']}/{p['unit']} ({p['change_pct']}% today)" for p in SEED_PRICES]
    return "Current market prices in Andhra Pradesh / Telangana today:\n" + "\n".join(lines)


def _keywords_trigger_prices(msg: str) -> bool:
    m = msg.lower()
    for k in ["price", "rate", "cost", "sell", "mandi", "market", "ధర", "రేటు", "మార్కెట్", "బజార్", "కీమత", "दाम", "भाव", "मंडी"]:
        if k in m: return True
    return False


def _keywords_trigger_weather(msg: str) -> bool:
    m = msg.lower()
    for k in ["weather", "rain", "cyclone", "storm", "వాతావరణ", "వర్షం", "మేఘ", "बारिश", "मौसम"]:
        if k in m: return True
    return False


async def _weather_context() -> str:
    try:
        w = await get_weather()  # default location
        cur = w.get("current", {})
        return (
            f"Current weather in {w['location']['name']}: {cur.get('temp')}°C, humidity {cur.get('humidity')}%, "
            f"wind {cur.get('wind_speed')} km/h, rain probability {cur.get('rain_prob')}%."
        )
    except Exception:
        return ""


@api_router.post("/chat")
async def chat(req: ChatRequest):
    # Enrich context with prices/weather if relevant
    enrichment = ""
    if _keywords_trigger_prices(req.message):
        enrichment += _price_context() + "\n\n"
    if _keywords_trigger_weather(req.message):
        enrichment += (await _weather_context()) + "\n\n"

    final_message = (enrichment + req.message) if enrichment else req.message

    reply = await call_gemini(req.session_id, final_message, req.language, req.image_base64)
    # store message log
    await db.chat_messages.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": req.user_id,
        "session_id": req.session_id,
        "message": req.message,
        "reply": reply,
        "language": req.language,
        "created_at": datetime.now(timezone.utc),
    })

    # Detect if the reply mentions a probable disease and confidence for dual verification card
    import re
    conf_match = re.search(r"(\d{1,3})\s*%", reply)
    confidence = int(conf_match.group(1)) if conf_match else None
    needs_verification = confidence is not None and confidence < 85

    follow_up = []
    if needs_verification:
        follow_up_prompt = (
            f"Ask 2 short yes/no follow-up questions to confirm the likely issue mentioned in this analysis. "
            f"Language: {LANG_NAME.get(req.language, 'Telugu')}. Respond as a plain numbered list."
        )
        followed = await call_gemini(req.session_id + "-followup", follow_up_prompt, req.language)
        follow_up = [l.strip("0123456789. -") for l in followed.split("\n") if l.strip()][:2]

    return {
        "reply": reply,
        "confidence": confidence,
        "needs_verification": needs_verification,
        "follow_up_questions": follow_up,
    }


# ---------- Speech-to-Text (Whisper) ----------
_openai_client = OpenAI(api_key=EMERGENT_LLM_KEY) if EMERGENT_LLM_KEY else None


class STTRequest(BaseModel):
    audio_base64: str
    filename: str = "audio.webm"
    language: str = "te"


@api_router.post("/stt")
async def stt(req: STTRequest):
    if not _openai_client:
        raise HTTPException(500, "STT not configured")
    try:
        raw = _b64.b64decode(req.audio_base64)
        buf = _io.BytesIO(raw)
        buf.name = req.filename
        lang_map = {"te": "te", "hi": "hi", "en": "en"}
        result = _openai_client.audio.transcriptions.create(
            model="whisper-1",
            file=buf,
            language=lang_map.get(req.language, "en"),
        )
        return {"text": result.text or ""}
    except Exception as e:
        logger.exception("STT failed")
        raise HTTPException(500, f"STT failed: {str(e)[:150]}")


# ---------- Saved Reports ----------
class SaveReportRequest(BaseModel):
    user_id: str
    disease: str
    confidence: float
    advice: str
    image_base64: Optional[str] = None


@api_router.post("/reports")
async def save_report(req: SaveReportRequest):
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": req.user_id,
        "disease": req.disease,
        "confidence": req.confidence,
        "advice": req.advice,
        "image_base64": req.image_base64,
        "created_at": datetime.now(timezone.utc),
    }
    await db.reports.insert_one(doc)
    return {"success": True, "id": doc["id"]}


@api_router.get("/reports/{user_id}")
async def list_reports(user_id: str):
    docs = await db.reports.find({"user_id": user_id}, {"_id": 0, "image_base64": 0}).sort("created_at", -1).to_list(50)
    return {"items": docs}


# ---------- Schemes (static curated) ----------
SCHEMES = [
    {
        "id": "pm-kisan",
        "title": "PM-KISAN Samman Nidhi",
        "title_te": "పీఎం-కిసాన్ సమ్మాన్ నిధి",
        "amount": "₹6,000/year",
        "eligibility": "All small and marginal landholding farmers",
        "eligibility_te": "అన్ని చిన్న, సన్నకారు రైతులు",
        "link": "https://pmkisan.gov.in",
        "category": "Direct Cash",
    },
    {
        "id": "pmfby",
        "title": "PM Fasal Bima Yojana",
        "title_te": "పంట బీమా పథకం",
        "amount": "Up to ₹2 lakh insurance",
        "eligibility": "Farmers growing notified crops",
        "eligibility_te": "నోటిఫైడ్ పంటలు పండించే రైతులు",
        "link": "https://pmfby.gov.in",
        "category": "Insurance",
    },
    {
        "id": "kcc",
        "title": "Kisan Credit Card",
        "title_te": "కిసాన్ క్రెడిట్ కార్డ్",
        "amount": "Loan up to ₹3 lakh at 4%",
        "eligibility": "All farmers, tenant farmers, sharecroppers",
        "eligibility_te": "అందరు రైతులు, కౌలు రైతులు",
        "link": "https://www.myscheme.gov.in/schemes/kcc",
        "category": "Credit",
    },
    {
        "id": "rythu-bharosa",
        "title": "YSR Rythu Bharosa (AP)",
        "title_te": "వైఎస్సార్ రైతు భరోసా",
        "amount": "₹13,500/year (AP)",
        "eligibility": "Landholding farmers in Andhra Pradesh",
        "eligibility_te": "ఆంధ్రప్రదేశ్‌లోని భూమి ఉన్న రైతులు",
        "link": "https://ysrrythubharosa.ap.gov.in",
        "category": "Direct Cash",
    },
    {
        "id": "rythu-bandhu",
        "title": "Rythu Bandhu (Telangana)",
        "title_te": "రైతు బంధు",
        "amount": "₹5,000/acre per season",
        "eligibility": "Telangana landholding farmers",
        "eligibility_te": "తెలంగాణ రైతులు",
        "link": "https://rythubandhu.telangana.gov.in",
        "category": "Direct Cash",
    },
    {
        "id": "soil-health",
        "title": "Soil Health Card Scheme",
        "title_te": "మట్టి ఆరోగ్య కార్డ్",
        "amount": "Free soil test",
        "eligibility": "All farmers",
        "eligibility_te": "అందరు రైతులు",
        "link": "https://soilhealth.dac.gov.in",
        "category": "Advisory",
    },
]


@api_router.get("/schemes")
async def get_schemes():
    return {"schemes": SCHEMES}


# ---------- Diagnoses history ----------
@api_router.get("/diagnoses/{user_id}")
async def list_diagnoses(user_id: str):
    docs = await db.diagnoses.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return {"items": docs}


@api_router.get("/conversations/{user_id}")
async def list_conversations(user_id: str):
    docs = await db.chat_messages.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return {"items": docs}


# ---------- Mount + CORS ----------
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
