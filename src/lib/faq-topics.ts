import slugify from "slugify";
import type { FaqEntry } from "../data/faq.ts";

/**
 * Where a question can be linked to: /awards#faq-<question>. The prefix keeps it from ever clashing with the
 * "#faq" section itself.
 */
export const faqAnchor = (question: string) =>
  `faq-${slugify(question, { lower: true, strict: true, locale: "en", trim: true })}`;

export interface FaqTopic {
  title: string;
  /** A Phosphor icon name. */
  icon: string;
  faqs: FaqEntry[];
}

// EmDash FAQs have no topic of their own, so each is placed by the words in its question: the first of these
// that matches has it. `order` is where the topic comes on the page, which follows someone through applying.
const TOPICS = [
  { order: 4, title: "After you apply", icon: "envelope-open", words: /unsuccessful|outcome|feedback|appeal|reapply/i },
  { order: 3, title: "Getting help", icon: "chats-teardrop", words: /additional needs|barriers|member of staff/i },
  { order: 2, title: "Your application", icon: "note-pencil", words: /application|online form/i },
  { order: 1, title: "Who and what we fund", icon: "seal-check", words: /eligible|can i apply|legal structure|years|support from unltd/i },
  // A question about anything else still shows
  { order: 5, title: "Other questions", icon: "question", words: /(?:)/ },
];

/** The questions under the topic each is about, without the topics that have none. */
export function groupFaqs(faqs: FaqEntry[]): FaqTopic[] {
  // "Am I eligible to make an application?" is about being eligible, whatever else it mentions
  const topicOf = ({ question }: FaqEntry) =>
    /\beligible\b/i.test(question)
      ? TOPICS.find(({ order }) => order === 1)
      : TOPICS.find(({ words }) => words.test(question));
  return TOPICS.toSorted((a, b) => a.order - b.order)
    .map((topic) => ({ title: topic.title, icon: topic.icon, faqs: faqs.filter((faq) => topicOf(faq) === topic) }))
    .filter((topic) => topic.faqs.length > 0);
}
