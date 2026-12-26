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
          <li>Uploaded images are read into server memory, analysed and discarded. TruthLens does not write them to disk or keep them.</li>
          <li>If the server is configured to use the Hugging Face inference API, the image is sent to Hugging Face for analysis.</li>
        </ul></section>
        <section><h2>Claims</h2><p>Your claim text is sent to the Brave Search API to find sources and to Google&apos;s Gemini API to analyse them. Those providers handle it under their own terms. TruthLens does not store claim history.</p></section>
        <section><h2>Website addresses</h2><p>The URL you enter is sent to Google Safe Browsing. TruthLens does not visit the address you submit.</p></section>
        <section><h2>Logs</h2><p>Server logs record technical metadata only (time, route, status, duration and a random request ID). They do not contain uploaded images, claims or URLs. Your IP address is used briefly in memory for rate limiting and is not stored by TruthLens. Hosting providers may keep their own standard access logs.</p></section>
        <section><h2>Your part</h2><p>Please avoid submitting sensitive personal information, private images or confidential links, since external providers process submitted content.</p></section>
      </div>
    </ToolShell>
  );
}
