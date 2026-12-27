import type { Metadata } from "next";
import { ToolShell } from "@/components/ToolUI";

export const metadata: Metadata = { title: "Privacy", description: "How TruthLens handles the content you submit." };

export default function PrivacyPage() {
  return (
    <ToolShell>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Privacy</h1>
      <p className="mt-3 text-lg text-muted">What happens to what you submit, described as the software actually works.</p>
      <div className="mt-10 space-y-8 leading-relaxed text-muted [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        <section><h2>No accounts</h2><p>TruthLens has no registration or login and no user database. We do not ask for your name or email.</p></section>
        <section><h2>Images</h2><ul>
          <li>Image classification is currently unavailable. Image uploads are not sent to an external detector.</li>
        </ul></section>
        <section><h2>Claims</h2><p>Your claim text is sent to Google&apos;s Gemini API for an AI-only assessment. No live web search or independent source verification is performed. Google handles it under its own terms. TruthLens does not store claim history.</p></section>
        <section><h2>Website addresses</h2><p>The URL is analyzed by TruthLens URL heuristics only. It is not sent to a threat database, and TruthLens does not visit it.</p></section>
        <section><h2>Logs</h2><p>Server logs record technical metadata only (time, route, status, duration and a random request ID). They do not contain uploaded images, claims or URLs. Your IP address is used briefly in memory for rate limiting and is not stored by TruthLens. Hosting providers may keep their own standard access logs.</p></section>
        <section><h2>Your part</h2><p>Please avoid submitting sensitive personal information or confidential claims, since Gemini processes claim text.</p></section>
      </div>
    </ToolShell>
  );
}

