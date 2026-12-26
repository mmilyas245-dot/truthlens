import pytest

from app.schemas.website import ThreatCheck
from app.services import website_service as ws
from app.utils.errors import AppError

BLOCKED = [
    "http://localhost/", "http://127.0.0.1/", "http://2130706433/", "http://0x7f000001/", "http://0177.0.0.1/",
    "http://127.1/", "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://169.254.169.254/latest/meta-data",
    "http://10.0.0.5/", "http://192.168.1.1/", "http://172.16.0.1/", "http://foo.internal/", "http://printer.local/",
    "http://intranet/", "javascript:alert(1)", "ftp://example.com/", "file:///etc/passwd", "data:text/html,hi",
    "http://exa mple.com", "http://", "not a url",
]


@pytest.mark.parametrize("url", BLOCKED)
def test_rejects_unsafe_urls(url):
    with pytest.raises(AppError) as e:
        ws.parse_and_validate(url)
    assert e.value.status_code in (400,)


@pytest.mark.parametrize("url", BLOCKED[:10])
def test_api_rejects_unsafe_urls(client, url):
    r = client.post("/api/v1/website/check", json={"url": url})
    assert r.status_code == 400
    assert r.json()["status"] == "error"


def test_valid_urls():
    p = ws.parse_and_validate("https://www.Example.co.uk/path?q=1#frag")
    assert p.host == "www.example.co.uk" and p.ext.top_domain_under_public_suffix == "example.co.uk"
    assert p.normalized == "https://www.example.co.uk/path?q=1"
    assert ws.parse_and_validate("example.com").scheme is None


def test_userinfo_host_is_real_host():
    p = ws.parse_and_validate("https://paypal.com@evil-site.com/login")
    assert p.host == "evil-site.com" and p.has_userinfo


def test_indicators_flag_lookalike():
    codes = {i.code for i in ws.find_indicators(ws.parse_and_validate("http://paypal-secure-login.xyz"))}
    assert {"brand_lookalike", "no_https", "sensitive_keyword"} <= codes
    assert not [i for i in ws.find_indicators(ws.parse_and_validate("https://paypal.com")) if i.code == "brand_lookalike"]


def test_missing_key_is_inconclusive_not_safe(client):
    r = client.post("/api/v1/website/check", json={"url": "https://example.com"})
    res = r.json()["result"]
    assert r.status_code == 200
    assert res["threat_check"]["status"] == "unavailable"
    assert res["classification"] == "inconclusive"
    assert res["https"]["is_https"] is True


def test_safe_browsing_match_and_clean(make_client, monkeypatch):
    client = make_client(SAFE_BROWSING_API_KEY="k")

    async def hit(url):
        return ThreatCheck(provider="g", status="checked", matched=True, threat_types=["MALWARE"], detail="x")

    async def clean(url):
        return ThreatCheck(provider="g", status="checked", matched=False, threat_types=[], detail="x")

    monkeypatch.setattr(ws, "check_safe_browsing", hit)
    assert client.post("/api/v1/website/check", json={"url": "https://bad-site.com"}).json()["result"]["classification"] == "known_threat"
    monkeypatch.setattr(ws, "check_safe_browsing", clean)
    r = client.post("/api/v1/website/check", json={"url": "https://example.com"}).json()["result"]
    assert r["classification"] == "no_known_threat" and "guarantee" in r["explanation"]
