import type { Envelope, FactResult, ImageResult, WebsiteResult } from "@/types/api";

const configuredBase = process.env.NEXT_PUBLIC_API_URL;
if (!configuredBase && process.env.NODE_ENV === "production") {
  throw new Error("NEXT_PUBLIC_API_URL must be configured for production builds.");
}
const BASE = (configuredBase ?? "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, public code: string, public status: number, public requestId?: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit, signal?: AbortSignal, base = BASE): Promise<Envelope<T>> {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 90_000);
  signal?.addEventListener("abort", () => timeout.abort());
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { ...init, signal: timeout.signal });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError(
      timeout.signal.aborted
        ? "The request took too long. Please try again."
        : "Could not reach the TruthLens service. Check your connection or try again shortly.",
      "network_error", 0,
    );
  } finally {
    clearTimeout(timer);
  }
  let body: unknown = null;
  try { body = await res.json(); } catch { /* non-JSON response */ }
  const data = body as { status?: string; request_id?: string; error?: { code?: string; message?: string } } | null;
  if (!res.ok || data?.status !== "success") {
    const fallback: Record<number, string> = {
      413: "That file is too large.", 429: "You're going a little fast. Please wait a moment and try again.",
      503: "This tool is temporarily unavailable.",
    };
    throw new ApiError(
      data?.error?.message ?? fallback[res.status] ?? "Something went wrong. Please try again.",
      data?.error?.code ?? "unknown_error", res.status, data?.request_id,
    );
  }
  return body as Envelope<T>;
}

export function analyzeImage(file: File, signal?: AbortSignal) {
  const form = new FormData();
  form.append("file", file);
  return request<ImageResult>("/api/v1/image/analyze", { method: "POST", body: form }, signal);
}

export function checkClaim(claim: string, signal?: AbortSignal) {
  return request<FactResult>("/api/fact/check", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ claim }),
  }, signal, "");
}

export function checkWebsite(url: string, signal?: AbortSignal) {
  return request<WebsiteResult>("/api/v1/website/check", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }),
  }, signal);
}

export async function getHealth(signal?: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(`${BASE}/health`, { signal, cache: "no-store" });
    const body = await response.json() as { status?: string };
    return response.ok && body.status === "ok";
  } catch { return false; }
}
