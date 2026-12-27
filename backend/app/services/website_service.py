"""Website URL heuristics only. TruthLens does not fetch sites or query a threat database."""
import ipaddress
import re
from dataclasses import dataclass
from urllib.parse import urlsplit

import tldextract

from app.schemas.website import (DomainInfo, HttpsInfo, Indicator, ThreatCheck, WebsiteResult)
from app.utils.errors import AppError

_extract = tldextract.TLDExtract(suffix_list_urls=(), cache_dir=None)  # bundled suffix list, no network

BLOCKED_SUFFIXES = (".localhost", ".local", ".internal", ".lan", ".home.arpa", ".localdomain", ".intranet", ".corp")
SHORTENERS = {"bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rebrand.ly", "cutt.ly", "shorturl.at"}
RISKY_TLDS = {"zip", "mov", "tk", "ml", "ga", "cf", "gq", "top", "click", "loan", "work", "country"}
BRANDS = ["paypal", "apple", "google", "microsoft", "amazon", "facebook", "instagram", "netflix",
          "binance", "coinbase", "metamask", "whatsapp", "dhl", "fedex", "icloud", "outlook"]
KEYWORDS = ["login", "signin", "verify", "secure", "account", "wallet", "update", "banking", "password"]
WEIGHT = {"low": 1, "medium": 2, "high": 3}
_NUMERIC_HOST = re.compile(r"^(0x[0-9a-f]+|\d+)(\.(0x[0-9a-f]+|\d+)){0,3}$", re.I)
_LABEL = re.compile(r"^[a-z0-9]([a-z0-9-]*[a-z0-9])?$")

LIMITATIONS = [
    "No live threat-intelligence database is connected, so TruthLens cannot confirm whether a URL is malicious.",
    "TruthLens does not visit the website, so page content, redirects and scripts are not inspected.",
    "HTTPS only means the connection is encrypted. Scam sites commonly use HTTPS.",
    "URL heuristics are rough signals, can flag legitimate sites, and cannot establish that a site is safe.",
]


@dataclass
class ParsedUrl:
    normalized: str
    scheme: str | None
    host: str
    port: int | None
    is_ip: bool
    ext: tldextract.tldextract.ExtractResult | None
    has_userinfo: bool
    path_query_len: int
    total_len: int


def _bad(code: str, message: str, status: int = 400) -> AppError:
    return AppError(status, code, message)


def _numeric_ipv4(host: str) -> ipaddress.IPv4Address | None:
    """Parse obfuscated IPv4 forms (decimal, hex, octal, short) the way inet_aton does."""
    if not _NUMERIC_HOST.match(host):
        return None
    nums = []
    for p in host.split("."):
        try:
            if p.lower().startswith("0x"):
                nums.append(int(p, 16))
            elif len(p) > 1 and p.startswith("0"):
                nums.append(int(p, 8))
            else:
                nums.append(int(p, 10))
        except ValueError:
            return None
    *head, last = nums
    if any(n > 255 for n in head) or last >= 256 ** (4 - len(head)):
        return None
    value = last
    for i, n in enumerate(head):
        value |= n << (8 * (3 - i))
    return ipaddress.IPv4Address(value)


def _as_ip(host: str) -> ipaddress.IPv4Address | ipaddress.IPv6Address | None:
    try:
        return ipaddress.ip_address(host)
    except ValueError:
        return _numeric_ipv4(host)


def parse_and_validate(raw: str) -> ParsedUrl:
    raw = (raw or "").strip()
    if not raw:
        raise _bad("invalid_url", "Please enter a website address.")
    if len(raw) > 2048:
        raise _bad("invalid_url", "That URL is too long.")
    if re.search(r"[\s\x00-\x1f\x7f]", raw):
        raise _bad("invalid_url", "The URL contains spaces or control characters.")

    explicit = re.match(r"^([a-zA-Z][a-zA-Z0-9+.\-]*)://", raw)
    if explicit:
        scheme: str | None = explicit.group(1).lower()
        if scheme not in ("http", "https"):
            raise _bad("unsupported_scheme", "Only http:// and https:// addresses can be checked.")
        candidate = raw
    else:
        if re.match(r"^(javascript|data|file|mailto|ftp|vbscript|blob|about):", raw, re.I):
            raise _bad("unsupported_scheme", "Only http:// and https:// addresses can be checked.")
        scheme, candidate = None, "http://" + raw.lstrip("/")

    try:
        parts = urlsplit(candidate)
        host = (parts.hostname or "").rstrip(".").lower()
        port = parts.port
    except ValueError as exc:
        raise _bad("invalid_url", "That does not look like a valid URL.") from exc
    if not host:
        raise _bad("invalid_url", "That does not look like a valid URL.")

    ip = _as_ip(host)
    if ip is not None:
        if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
            ip = ip.ipv4_mapped
        if not ip.is_global:
            raise _bad("blocked_destination", "Private, local and reserved network addresses cannot be checked.")
        shown = f"[{ip}]" if ip.version == 6 else str(ip)
        ext, host_out, is_ip = None, str(ip), True
    else:
        if host == "localhost" or host.endswith(BLOCKED_SUFFIXES):
            raise _bad("blocked_destination", "Private, local and reserved network addresses cannot be checked.")
        try:
            ascii_host = host.encode("idna").decode("ascii")
        except UnicodeError as exc:
            raise _bad("invalid_url", "That domain name is not valid.") from exc
        labels = ascii_host.split(".")
        if len(ascii_host) > 253 or any(not _LABEL.match(lb) or len(lb) > 63 for lb in labels):
            raise _bad("invalid_url", "That domain name is not valid.")
        ext = _extract(ascii_host)
        if not ext.suffix or not ext.domain:
            raise _bad("invalid_url", "That is not a public website domain (for example example.com).")
        shown, host_out, is_ip = ascii_host, ascii_host, False

    netloc = shown + (f":{port}" if port else "")
    path_query = (parts.path or "/") + (f"?{parts.query}" if parts.query else "")
    return ParsedUrl(
        normalized=f"{scheme or 'http'}://{netloc}{path_query}", scheme=scheme, host=host_out, port=port,
        is_ip=is_ip, ext=ext, has_userinfo="@" in parts.netloc, path_query_len=len(path_query), total_len=len(raw),
    )


def find_indicators(p: ParsedUrl) -> list[Indicator]:
    out: list[Indicator] = []

    def add(code: str, sev: str, desc: str) -> None:
        out.append(Indicator(code=code, severity=sev, description=desc))  # type: ignore[arg-type]

    if p.has_userinfo:
        add("userinfo", "high", "The address contains '@' credentials, a trick used to disguise the real destination.")
    if p.is_ip:
        add("ip_host", "medium", "The site uses a raw IP address instead of a domain name.")
    if p.scheme == "http":
        add("no_https", "low", "The address uses unencrypted HTTP.")
    if p.port not in (None, 80, 443):
        add("odd_port", "low", f"The address uses a non-standard port ({p.port}).")
    if p.total_len > 200:
        add("long_url", "low", "The URL is unusually long.")
    if p.ext:
        host, domain, sub = p.host, p.ext.domain, p.ext.subdomain
        reg = p.ext.top_domain_under_public_suffix if hasattr(p.ext, "top_domain_under_public_suffix") else p.ext.registered_domain
        if any(lb.startswith("xn--") for lb in host.split(".")):
            add("punycode", "medium", "The domain uses internationalised (punycode) characters that can imitate other sites.")
        if reg in SHORTENERS:
            add("shortener", "medium", "A link shortener hides the real destination.")
        if p.ext.suffix.split(".")[-1] in RISKY_TLDS:
            add("risky_tld", "low", f"The '.{p.ext.suffix}' domain ending is frequently used for abusive sites.")
        if sub and len(sub.split(".")) >= 4:
            add("many_subdomains", "low", "The address has an unusually large number of subdomains.")
        if host.count("-") >= 3:
            add("many_hyphens", "low", "The domain contains many hyphens.")
        for brand in BRANDS:
            if brand in (sub or "").split(".") or (brand in domain and domain != brand) or brand in (sub or ""):
                add("brand_lookalike", "medium",
                    f"The address mentions '{brand}' but is not the official {brand} domain.")
                break
        if any(k in host for k in KEYWORDS):
            add("sensitive_keyword", "low", "The domain contains words often used in phishing pages (login, verify, secure...).")
    return out


def assess(indicators: list[Indicator]) -> tuple[str, str]:
    score = sum(WEIGHT[i.severity] for i in indicators)
    if score >= 3:
        return "suspicious", "The address has several characteristics sometimes used in deceptive links. This is a URL-only heuristic, not a threat-database match."
    return "inconclusive", "URL structure alone is not enough to tell whether this site is safe or malicious. No live threat lookup was performed."


async def check_website(raw_url: str) -> WebsiteResult:
    p = parse_and_validate(raw_url)
    indicators = find_indicators(p)
    threat = ThreatCheck(
        provider="Live threat database",
        status="unavailable",
        matched=False,
        threat_types=[],
        detail="No threat database is connected. This check only inspects the address structure and HTTPS scheme.",
    )
    classification, explanation = assess(indicators)
    if p.scheme is None:
        https = HttpsInfo(is_https=None, status="No scheme was provided, so HTTPS could not be assessed.")
    elif p.scheme == "https":
        https = HttpsInfo(is_https=True, status="Uses HTTPS (encrypted). This does not mean the site is trustworthy.")
    else:
        https = HttpsInfo(is_https=False, status="Uses plain HTTP: traffic is not encrypted.")
    ext = p.ext
    domain = DomainInfo(
        hostname=p.host,
        registered_domain=(ext.top_domain_under_public_suffix if ext and hasattr(ext, "top_domain_under_public_suffix")
                           else (ext.registered_domain if ext else None)) or None,
        subdomain=(ext.subdomain or None) if ext else None,
        suffix=(ext.suffix or None) if ext else None,
        is_ip_address=p.is_ip,
        is_punycode=any(lb.startswith("xn--") for lb in p.host.split(".")),
    )
    return WebsiteResult(
        classification=classification, normalized_url=p.normalized, https=https, domain=domain,  # type: ignore[arg-type]
        threat_check=threat, indicators=indicators, explanation=explanation, limitations=LIMITATIONS,
    )

