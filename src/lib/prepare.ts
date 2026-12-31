// What an applicant gets ready before they apply, each with a guide in the resources.

export const BUDGET_GUIDE = "/resources/prepare-your-budget/your-application-budget";
export const FINANCIAL_DATA_GUIDE = "/resources/prepare-your-financial-data/introduction-to-your-financial-data";

/** The grants that can't be applied for without financial data, by the slugs made from their titles (grantSlug in award-entry.ts). */
const WITH_FINANCIAL_DATA = ["scaling-up", "growth"];

export const needsFinancialData = (grantSlug?: string) => WITH_FINANCIAL_DATA.includes(grantSlug ?? "");
