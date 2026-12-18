import type { CacheHint } from "emdash";
import { getEmDashCollection } from "./drafts.ts";
import type { FaqEntry } from "../data/faq.ts";

// Reads FAQs straight from EmDash's database in the Worker. Do not import this
// from a prerendered page, and do not import @data/faq's values here: that
// module reads EmDash over HTTP at build time.

/** Every published FAQ, alphabetically by question (EmDash FAQs have no manual order). */
export async function getFaqs(): Promise<{ faqs: FaqEntry[]; cacheHints: CacheHint[] }> {
  const result = await getEmDashCollection("faqs", { status: "published", limit: 100 });
  if (result.error) throw result.error;

  const faqs = result.entries.map((entry) => ({
    question: String(entry.data.title ?? "").trim(),
    answer: String((entry.data as Record<string, any>).answer ?? "").trim(),
  }));
  faqs.sort((a, b) => a.question.localeCompare(b.question, "en-GB"));
  return { faqs, cacheHints: [result.cacheHint] };
}
