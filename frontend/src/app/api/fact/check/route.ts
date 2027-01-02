import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 90;

type SearchSource = { source_id: number; title: string; url: string; text: string };

const searchRequestTimes: number[] = [];
const SEARCH_WINDOW_MS = 60_000;
const SEARCH_LIMIT_PER_INSTANCE = 5;

function reserveSearchSlot(): boolean {
  const now = Date.now();
  while (searchRequestTimes.length && now - searchRequestTimes[0] >= SEARCH_WINDOW_MS) {
    searchRequestTimes.shift();
  }
  if (searchRequestTimes.length >= SEARCH_LIMIT_PER_INSTANCE) return false;
  searchRequestTimes.push(now);
  return true;
}

function parseSources(payload: unknown): SearchSource[] {
  if (!payload || typeof payload !== "object") return [];
  const root = payload as {
    code?: unknown;
    data?: { webPages?: { value?: unknown } };
  };
  if (String(root.code ?? "") !== "200" || !Array.isArray(root.data?.webPages?.value)) return [];

  const sources: SearchSource[] = [];
  for (const item of root.data.webPages.value.slice(0, 5)) {
    if (!item || typeof item !== "object") continue;
    const result = item as { name?: unknown; url?: unknown; text?: unknown; snippet?: unknown };
    const title = String(result.name ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    const url = String(result.url ?? "").trim();
    const text = String(result.text ?? result.snippet ?? "").replace(/\s+/g, " ").trim().slice(0, 1800);
    try {
      const parsed = new URL(url);
      if (!title || !text || !["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) continue;
    } catch {
      continue;
    }
    sources.push({ source_id: sources.length + 1, title, url, text });
  }
  return sources;
}

function sendBackendResponse(response: Response, body: string): Response {
  return new Response(body, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/json",
      "Cache-Control": "no-store",
    },
  });
}

async function geminiFallback(claim: string): Promise<Response> {
  const backend = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!backend) {
    return NextResponse.json({
      status: "error", request_id: crypto.randomUUID(),
      error: { code: "backend_unconfigured", message: "The TruthLens backend URL is not configured." },
    }, { status: 503 });
  }
  try {
    const response = await fetch(`${backend}/api/v1/fact/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ claim }),
      cache: "no-store",
      signal: AbortSignal.timeout(85_000),
    });
    return sendBackendResponse(response, await response.text());
  } catch {
    return NextResponse.json({
      status: "error", request_id: crypto.randomUUID(),
      error: { code: "backend_unavailable", message: "The TruthLens backend could not be reached." },
    }, { status: 502 });
  }
}

export async function POST(request: Request): Promise<Response> {
  let claim = "";
  try {
    const body = await request.json() as { claim?: unknown };
    claim = typeof body.claim === "string" ? body.claim.replace(/\s+/g, " ").trim() : "";
  } catch {
    return NextResponse.json({
      status: "error", request_id: crypto.randomUUID(),
      error: { code: "validation_error", message: "Submit a valid claim to check." },
    }, { status: 400 });
  }
  if (claim.length < 10 || claim.length > 1000) {
    return NextResponse.json({
      status: "error", request_id: crypto.randomUUID(),
      error: { code: "validation_error", message: "The claim must contain 10 to 1000 characters." },
    }, { status: 422 });
  }

  const langSearchKey = process.env.LANGSEARCH_API_KEY;
  if (!langSearchKey || !reserveSearchSlot()) return geminiFallback(claim);

  let sources: SearchSource[] = [];
  try {
    const searchResponse = await fetch("https://api.langsearch.com/v1/web-search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${langSearchKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: claim,
        count: 5,
        contents: { text: { maxCharacters: 1800 } },
        freshness: "noLimit",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    if (!searchResponse.ok) return geminiFallback(claim);
    sources = parseSources(await searchResponse.json());
  } catch {
    return geminiFallback(claim);
  }
  if (sources.length === 0) return geminiFallback(claim);

  const backend = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!backend) return geminiFallback(claim);
  const signedBody = JSON.stringify({ claim, sources });
  const signature = createHmac("sha256", langSearchKey).update(signedBody).digest("hex");
  try {
    const response = await fetch(`${backend}/api/v1/fact/check/evidence`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-TruthLens-Signature": signature,
      },
      body: signedBody,
      cache: "no-store",
      signal: AbortSignal.timeout(85_000),
    });
    const responseBody = await response.text();
    if (response.status === 401 || response.status === 404) return geminiFallback(claim);
    return sendBackendResponse(response, responseBody);
  } catch {
    return geminiFallback(claim);
  }
}
