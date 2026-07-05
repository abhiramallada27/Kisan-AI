import os
import pytest
import requests
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).parent.parent.parent / "frontend" / ".env")

BASE_URL = os.environ["EXPO_PUBLIC_BACKEND_URL"].rstrip("/")


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def test_image_b64():
    p = Path("/tmp/leaf_b64.txt")
    if p.exists():
        return p.read_text().strip()
    # generate small realistic-ish image
    from PIL import Image, ImageDraw
    import base64, random
    img = Image.new("RGB", (200, 200), (34, 139, 34))
    d = ImageDraw.Draw(img)
    for _ in range(30):
        x, y = random.randint(0, 199), random.randint(0, 199)
        r = random.randint(3, 10)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(200, 180, 40))
    img.save("/tmp/leaf.jpg", "JPEG", quality=80)
    return base64.b64encode(open("/tmp/leaf.jpg", "rb").read()).decode()
