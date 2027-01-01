import { COPY } from "./awards-copy.ts";

// What an applicant gets ready before they apply, each with a guide in the resources.

export const BUDGET_GUIDE = COPY.before_you_apply.budget_url;
export const FINANCIAL_DATA_GUIDE = COPY.before_you_apply.financial_data_url;

/** The grants that can't be applied for without financial data, by the slugs made from their titles (grantSlug in award-entry.ts). */
const WITH_FINANCIAL_DATA = ["scaling-up", "growth"];

export const needsFinancialData = (grantSlug?: string) => WITH_FINANCIAL_DATA.includes(grantSlug ?? "");
