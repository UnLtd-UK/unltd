/**
 * Application Process Stages Data
 *
 * Defines the 3 stages of the application process:
 * Assessment → Interview → Result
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
        title: "Apply",
        subtitle: "Prepare your application",
        steps: [
            {
                icon: "pencil-simple-line",
                title: "Submit your application",
                subtitle:
                    "Complete all sections of the application form through our portal.",
            },
            {
                icon: "hourglass-medium",
                title: "Submit before deadline",
                subtitle:
                    "We assess applications in rounds. Submit before the round closes or capacity is full to be considered.",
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
        title: "Application review",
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
                    "Support Managers discuss your application together. Strong applications are invited to panel.",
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
        title: "Panel & recommendation",
        subtitle: "Meet with our panel",
        steps: [
            {
                icon: "users-three",
                title: "Panel meeting",
                subtitle:
                    "Discuss your venture with staff and experienced social entrepreneurs in a supportive setting.",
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
        title: "Result",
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
            icon: "handshake",
            title: "Welcome to the community",
            subtitle:
                "Invitation to our welcome workshop and an introduction to your dedicated Support Manager.",
        },
        unsuccessful: {},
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
