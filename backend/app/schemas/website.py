from typing import Literal

from pydantic import BaseModel, Field

WebsiteClassification = Literal["no_known_threat", "suspicious", "known_threat", "inconclusive"]


class WebsiteRequest(BaseModel):
    url: str = Field(min_length=1, max_length=2048)


class HttpsInfo(BaseModel):
    is_https: bool | None  # None = no scheme supplied
    status: str


class DomainInfo(BaseModel):
    hostname: str
    registered_domain: str | None
    subdomain: str | None
    suffix: str | None
    is_ip_address: bool
    is_punycode: bool


class ThreatCheck(BaseModel):
    provider: str
    status: Literal["checked", "unavailable", "error"]
    matched: bool
    threat_types: list[str]
    detail: str


class Indicator(BaseModel):
    code: str
    severity: Literal["low", "medium", "high"]
    description: str


class WebsiteResult(BaseModel):
    classification: WebsiteClassification
    normalized_url: str
    https: HttpsInfo
    domain: DomainInfo
    threat_check: ThreatCheck
    indicators: list[Indicator]
    explanation: str
    limitations: list[str]
