"""
Kisan AI backend API tests - covers auth, lands, weather, prices, schemes, chat, diagnose.
"""
import uuid
import pytest


# ----------- Health -----------
def test_root_health(api, base_url):
    r = api.get(f"{base_url}/api/")
    assert r.status_code == 200
    d = r.json()
    assert "Kisan AI" in d.get("message", "")


# ----------- Auth: Register / Login / OTP / Google -----------
@pytest.fixture(scope="module")
def registered_user(api, base_url):
    unique = uuid.uuid4().hex[:6]
    payload = {"name": f"TEST_Ramesh_{unique}", "pin": "1234", "language": "te",
               "phone": f"9{uuid.uuid4().int % 1000000000:09d}"}
    r = api.post(f"{base_url}/api/auth/register", json=payload)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "_id" not in data
    assert data["name"] == payload["name"]
    assert data["language"] == "te"
    assert "id" in data
    yield {"user": data, "pin": payload["pin"], "phone": payload["phone"]}
    # cleanup
    api.delete(f"{base_url}/api/auth/{data['id']}")


def test_register_returns_user_no_underscore_id(registered_user):
    u = registered_user["user"]
    assert "_id" not in u
    assert u["id"]


def test_login_success(api, base_url, registered_user):
    r = api.post(f"{base_url}/api/auth/login",
                 json={"name": registered_user["user"]["name"], "pin": registered_user["pin"]})
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["id"] == registered_user["user"]["id"]


def test_login_wrong_pin_returns_401(api, base_url, registered_user):
    r = api.post(f"{base_url}/api/auth/login",
                 json={"name": registered_user["user"]["name"], "pin": "9999"})
    assert r.status_code == 401


def test_otp_send_returns_demo_otp(api, base_url):
    r = api.post(f"{base_url}/api/auth/otp/send", json={"phone": "9999999999"})
    assert r.status_code == 200
    d = r.json()
    assert d.get("demo_otp") == "123456"


def test_otp_verify_success(api, base_url):
    api.post(f"{base_url}/api/auth/otp/send", json={"phone": "9999999998"})
    r = api.post(f"{base_url}/api/auth/otp/verify", json={"phone": "9999999998", "otp": "123456"})
    assert r.status_code == 200
    assert r.json().get("verified") is True


def test_otp_verify_wrong(api, base_url):
    r = api.post(f"{base_url}/api/auth/otp/verify", json={"phone": "9999999998", "otp": "000000"})
    assert r.status_code == 401


def test_google_login_creates_user(api, base_url):
    email = f"TEST_{uuid.uuid4().hex[:8]}@gmail.com"
    r = api.post(f"{base_url}/api/auth/google",
                 json={"email": email, "name": "TEST_Google", "language": "te"})
    assert r.status_code == 200
    d = r.json()
    assert d["google_email"] == email
    assert "_id" not in d
    # cleanup
    api.delete(f"{base_url}/api/auth/{d['id']}")


# ----------- Weather -----------
def test_weather_returns_structure(api, base_url):
    r = api.get(f"{base_url}/api/weather")
    assert r.status_code == 200, r.text
    d = r.json()
    assert "current" in d and "hourly" in d and "daily" in d
    assert d["current"].get("temp") is not None
    assert isinstance(d["hourly"], list) and len(d["hourly"]) > 0
    # alert can be None or object


# ----------- Prices -----------
@pytest.mark.parametrize("market", ["local", "apmc", "export"])
def test_prices_by_market(api, base_url, market):
    r = api.get(f"{base_url}/api/prices?market={market}")
    assert r.status_code == 200, r.text
    d = r.json()
    assert isinstance(d["prices"], list) and len(d["prices"]) >= 6
    assert "prediction" in d and d["prediction"]["crop"]
    assert d.get("pro_tip")
    assert d.get("alert")
    if market == "export":
        # verify export price multiplier logic
        assert d["prices"][0]["market"] == "Export Hub"


# ----------- Schemes -----------
def test_schemes_min_six(api, base_url):
    r = api.get(f"{base_url}/api/schemes")
    assert r.status_code == 200
    d = r.json()
    assert isinstance(d["schemes"], list)
    assert len(d["schemes"]) >= 6
    s0 = d["schemes"][0]
    for k in ["title", "title_te", "amount", "eligibility", "category", "link"]:
        assert k in s0, f"missing {k}"


# ----------- Lands -----------
def test_lands_crud(api, base_url, registered_user):
    uid = registered_user["user"]["id"]
    payload = {"user_id": uid, "name": "TEST_Farm1", "crop": "Rice", "acres": 2.5, "ownership": "own"}
    r = api.post(f"{base_url}/api/lands", json=payload)
    assert r.status_code == 200, r.text
    land = r.json()
    assert land["name"] == "TEST_Farm1"
    land_id = land["id"]

    # list
    r2 = api.get(f"{base_url}/api/lands/{uid}")
    assert r2.status_code == 200
    lands = r2.json()
    assert any(l["id"] == land_id for l in lands)

    # delete
    r3 = api.delete(f"{base_url}/api/lands/{land_id}")
    assert r3.status_code == 200

    r4 = api.get(f"{base_url}/api/lands/{uid}")
    assert not any(l["id"] == land_id for l in r4.json())


# ----------- Chat (LLM) -----------
def test_chat_returns_telugu_reply(api, base_url):
    sid = f"TEST_sess_{uuid.uuid4().hex[:6]}"
    r = api.post(f"{base_url}/api/chat", json={
        "session_id": sid,
        "message": "నా వరి ఆకులు పసుపు రంగులోకి మారుతున్నాయి. దీనికి కారణం ఏమిటి?",
        "language": "te",
    }, timeout=60)
    assert r.status_code == 200, r.text
    d = r.json()
    assert "reply" in d and len(d["reply"]) > 0
    # follow-up presence conditional on confidence<85
    if d.get("needs_verification"):
        assert isinstance(d.get("follow_up_questions"), list)


# ----------- Diagnose + Verify -----------
def test_diagnose_and_verify(api, base_url, test_image_b64):
    r = api.post(f"{base_url}/api/diagnose", json={
        "image_base64": test_image_b64,
        "symptoms": ["yellow leaves", "brown spots"],
        "description": "Rice leaves turning yellow with brown spots",
        "language": "te",
    }, timeout=90)
    assert r.status_code == 200, r.text
    d = r.json()
    assert "disease" in d and "confidence" in d
    assert isinstance(d["confidence"], int)
    assert "needs_verification" in d

    # verify (whether or not needs_verification)
    answers = [{"question": q, "answer": "Yes"} for q in (d.get("follow_up_questions") or ["Are leaves turning yellow?"])]
    r2 = api.post(f"{base_url}/api/diagnose/verify", json={
        "initial_diagnosis": d["disease"],
        "initial_confidence": d["confidence"],
        "answers": answers,
        "language": "te",
    }, timeout=90)
    assert r2.status_code == 200, r2.text
    d2 = r2.json()
    assert d2["verified"] is True
    assert d2["confidence"] >= d["confidence"]  # should increase
