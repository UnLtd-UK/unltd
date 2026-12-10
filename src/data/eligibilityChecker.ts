/**
 * Eligibility Checker Data
 *
 * Configuration for the eligibility checker component.
 */

export interface CheckerBenefit {
    text: string;
    iconName: string;
}

export const benefits: CheckerBenefit[] = [
    { text: "No account required", iconName: "check-circle" },
    { text: "Instant results", iconName: "sparkle" },
    { text: "Email confirmation", iconName: "envelope" },
];

export const checkerUrl = "https://unltduk.typeform.com/awards-checker";

// Typeform live embed ID
export const typeformLiveId = "01KA7RWQS22SHZE07GHDBWDV37";
