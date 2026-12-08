// The application's `stage` value decides which stage the portal question is pre-selected to.
export const STAGES: Record<string, { portalValue: string; stageText: string }> = {
  "forming-i-have-an-idea": {
    portalValue: "forming-i-have-an-idea",
    stageText: "is an idea or not yet trading",
  },
  "ive-been-trading-for-less-than-1-year": {
    portalValue: "i've-been-trading-for-less-than-one-year",
    stageText: "has been trading for less than 1 year",
  },
  "ive-been-trading-for-1-year": {
    portalValue: "i've-been-trading-for-one-year-or-more",
    stageText: "has been trading for 1 to 4 years",
  },
};
