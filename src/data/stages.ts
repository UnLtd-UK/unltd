/**
 * Application Process Stages Data
 *
 * Defines the 3 stages of the application process:
 * Assessment → Interview → Decision
 *
 * Used by the RoundStage component to display the application journey.
 * Stage phases map to RoundPhase values for active-stage highlighting.
 */

export interface StageStep {
    icon: string;
    title: string;
    subtitle: string;
}

export interface StageOutcome {
    /** Phosphor icon name */
    icon?: string;
    title?: string;
    subtitle?: string;
}

export interface Stage {
    /** Phosphor icon name */
    icon: string;
    /** Tailwind colour key for theming */
    colour: "purple" | "yellow" | "blue";
    /** Stage heading */
    title: string;
    /** Short description under heading */
    subtitle: string;
    /** Sub-steps within this stage (empty for result) */
    steps: StageStep[];
    /** Maps to the round phase for active highlighting */
    phase: string;
    /** Stage number in the application process */
    stage: number;
    /** Outcome if successful (only for result stage) */
    successful: StageOutcome | null;
    /** Outcome if unsuccessful */
    unsuccessful: StageOutcome | null;
}

export const stages: Stage[] = [
    {
        icon: "cursor-click",
        colour: "purple",
        title: "Application Stage",
        subtitle: "Prepare your application",
        steps: [
            {
                icon: "list-checks",
                title: "Check your eligibility",
                subtitle:
                    "Complete our eligibility checker. It's a required first step before you can apply.",
            },
            {
                icon: "pencil-simple-line",
                title: "Submit your application",
                subtitle:
                    "Complete all sections of the application form through our portal. We assess applications in Rounds, so submit before the Round closes or capacity is full to be considered.",
            },
        ],
        phase: "apply",
        stage: 1,
        successful: {},
        unsuccessful: {},
    },
    {
        icon: "magnifying-glass",
        colour: "purple",
        title: "Review Stage",
        subtitle: "We review your application",
        steps: [
            {
                icon: "clipboard-text",
                title: "Suitability check",
                subtitle:
                    "Your application is reviewed against our eligibility criteria and our three key assessment areas: social impact, inclusion and financial sustainability.",
            },
            {
                icon: "users",
                title: "Support Manager assessment",
                subtitle:
                    "Support Managers discuss your application together. Strong applications are invited to Panel.",
            },
        ],
        phase: "assessment",
        stage: 2,
        successful: {},
        unsuccessful: {
            icon: "envelope-open",
            title: "If unsuccessful",
            subtitle:
                "Receive feedback on the main reason your application was unsuccessful and links to other funding and support available.",
        },
    },
    {
        icon: "chats",
        colour: "purple",
        title: "Panel Stage",
        subtitle: "Meet with our Panel",
        steps: [
            {
                icon: "users-three",
                title: "Panel meeting",
                subtitle:
                    "Discuss your venture with staff and experienced Social Entrepreneurs in a supportive setting.",
            },
            {
                icon: "gavel",
                title: "Committee approval",
                subtitle:
                    "Final recommendations go to our Awards Committee for approval.",
            },
        ],
        phase: "interview",
        stage: 3,
        successful: {},
        unsuccessful: {
            icon: "envelope-open",
            title: "If unsuccessful",
            subtitle:
                "Receive feedback on your venture highlighting strengths, suggestions for improvement and links to other funding and support available.",
        },
    },
    {
        icon: "medal",
        colour: "purple",
        title: "Decision Stage",
        subtitle: "Receive your decision",
        steps: [
            {
                icon: "certificate",
                title: "Award approval",
                subtitle:
                    "Receive your Award amount, approved budget and details on how to accept our offer.",
            }
        ],
        phase: "results",
        stage: 4,
        successful: {
            icon: "trophy",
            title: "You are an Award winner",
            subtitle:
                "Welcome to the community. Invitation to our welcome workshop and an introduction to your dedicated Support Manager.",
        },
        unsuccessful: {
            icon: "envelope-open",
            title: "If unsuccessful",
            subtitle:
                "Receive our decision and feedback on your venture highlighting strengths, suggestions for improvement and links to other funding and support available.",
        },
    },
];

/**
 * Colour classes for stage theming.
 * Maps the stage `colour` key to Tailwind utility classes.
 */
export const stageColourClasses: Record<
    Stage["colour"],
    {
        bg: string;
        bgLight: string;
        border: string;
        text: string;
        icon: string;
        badge: string;
        glow: string;
    }
> = {
    purple: {
        bg: "bg-foreground/10",
        bgLight: "bg-foreground/5",
        border: "border-highlight",
        text: "text-foreground",
        icon: "text-highlight",
        badge: "bg-foreground/10 text-foreground ring-border",
        glow: "shadow-black/10",
    },
    yellow: {
        bg: "bg-primary/20",
        bgLight: "bg-primary/10",
        border: "border-highlight/30",
        text: "text-accent-text",
        icon: "text-accent-text",
        badge: "bg-primary/20 text-accent-text ring-highlight/30",
        glow: "shadow-black/10",
    },
    blue: {
        bg: "bg-sky-500/20",
        bgLight: "bg-sky-500/10",
        border: "border-sky-400/30",
        text: "text-sky-700 dark:text-sky-300",
        icon: "text-sky-700 dark:text-sky-400",
        badge: "bg-sky-500/20 text-sky-700 dark:text-sky-300 ring-sky-500/30",
        glow: "shadow-sky-500/20",
    },
};
