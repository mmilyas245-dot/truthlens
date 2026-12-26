export interface Envelope<T> {
  status: "success";
  request_id: string;
  result: T;
  processing_time_ms: number;
}

export type ImageClassification = "likely_ai" | "possible_manipulation" | "no_strong_indicators" | "inconclusive";
export interface ImageResult {
  classification: ImageClassification;
  model_id: string;
  model_label: string | null;
  ai_score: number | null;
  explanation: string;
  indicators: string[];
  metadata: Record<string, string | number | null>;
  image: { width: number; height: number; format: string; size_bytes: number };
  limitations: string[];
}

export type Verdict = "supported" | "contradicted" | "misleading" | "insufficient_evidence";
export interface Source { title: string; url: string; snippet: string; date: string | null; domain: string }
export interface EvidenceItem { source: Source; note: string }
export interface FactResult {
  verdict: Verdict;
  evidence_strength: "low" | "moderate" | "strong";
  explanation: string;
  supporting: EvidenceItem[];
  contradicting: EvidenceItem[];
  sources_considered: Source[];
  search_provider: string;
  limitations: string[];
}

export type WebsiteClassification = "no_known_threat" | "suspicious" | "known_threat" | "inconclusive";
export interface WebsiteResult {
  classification: WebsiteClassification;
  normalized_url: string;
  https: { is_https: boolean | null; status: string };
  domain: {
    hostname: string; registered_domain: string | null; subdomain: string | null; suffix: string | null;
    is_ip_address: boolean; is_punycode: boolean;
  };
  threat_check: { provider: string; status: "checked" | "unavailable" | "error"; matched: boolean; threat_types: string[]; detail: string };
  indicators: { code: string; severity: "low" | "medium" | "high"; description: string }[];
  explanation: string;
  limitations: string[];
}
