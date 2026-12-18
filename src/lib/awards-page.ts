import type { CacheHint } from "emdash";
import type { AstroGlobal } from "astro";
import type { Event } from "@data/eventCollections";
import type { FaqEntry } from "@data/faq.ts";
import type { RoundEntry } from "@data/rounds.ts";
import type { MediaItem } from "./emdash.ts";
import { getFaqs } from "./faqs-runtime.ts";
import { WELSH_GOVERNMENT_LOGO_ID } from "./media-ids.ts";
import { getMediaItem } from "./media-runtime.ts";
import { getPastProgrammes, type PastProgramme } from "./programmes-runtime.ts";
import { getRounds } from "./rounds-runtime.ts";
import { loadProgrammeEvents } from "./site-shell.ts";

/** What the round components and the "Need help applying?" section (events, FAQs) show. */
export interface AwardsPageData {
  faqs: FaqEntry[];
  rounds: RoundEntry[];
  programmeEvents: Event[];
  welshGovernmentLogo: MediaItem;
  pastProgrammes: PastProgramme[];
  cacheHints: CacheHint[];
}

/**
 * The content the /awards page and the eligibility result pages share, read
 * from EmDash in the Worker. The upcoming events come from the build (Eventbrite).
 */
export async function loadAwardsPageData(context: Pick<AstroGlobal, "isPrerendered" | "url" | "request">): Promise<AwardsPageData> {
  const [
    { faqs, cacheHints: faqHints },
    { rounds, cacheHints: roundHints },
    programmeEvents,
    welshGovernmentLogo,
    { programmes: pastProgrammes, cacheHints: programmeHints },
  ] = await Promise.all([
    getFaqs(),
    getRounds(),
    loadProgrammeEvents(context),
    getMediaItem(WELSH_GOVERNMENT_LOGO_ID),
    getPastProgrammes(),
  ]);
  return {
    faqs,
    rounds,
    programmeEvents,
    welshGovernmentLogo,
    pastProgrammes,
    cacheHints: [...faqHints, ...roundHints, ...programmeHints],
  };
}
