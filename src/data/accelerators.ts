/**
 * Accelerators promoted in the notice at the bottom of every page
 * (components/AcceleratorNotice.astro).
 *
 * To promote another accelerator, add an entry. Visitors who dismissed the
 * notice before will see it again, but only with the accelerators they haven't
 * seen. To stop promoting one, remove its entry.
 *
 * Colour classes are written out in full so Tailwind can find them.
 */
export interface Accelerator {
    /** Remembered in the visitor's browser once they dismiss the notice, so don't change it. */
    id: string;
    name: string;
    /** Path of the accelerator's page. The notice hides this entry on that page. */
    href: string;
    funder?: string;
    /** One sentence. Hidden on small screens to keep the notice short. */
    summary: string;
    /** Phosphor icon name. */
    icon: string;
    /** Left edge of the entry. */
    stripe: string;
    /** Icon badge. */
    badge: string;
}

export const accelerators: Accelerator[] = [
    {
        id: "community-climate-action",
        name: "Community Climate Action Accelerator",
        href: "/community-climate-action",
        summary:
            "Awards of up to £8,000 and support for early-stage social entrepreneurs taking practical climate action in their communities.",
        icon: "leaf",
        stripe: "bg-emerald-600",
        badge: "bg-emerald-100 text-emerald-800",
    },
    {
        id: "future-pathways",
        name: "Future Pathways Accelerator",
        // Update once the page is published in EmDash.
        href: "/future-pathways",
        funder: "Funded by the Office for the Impact Economy",
        summary:
            "Support for early-stage social entrepreneurs working to prevent homelessness and end rough sleeping.",
        icon: "house-line",
        stripe: "bg-orange-500",
        badge: "bg-orange-100 text-orange-800",
    },
];
