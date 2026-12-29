/**
 * PersonCard — Shared card component for Hope Map entries.
 * Used in both ListView (as a grid card) and MapView (in popup).
 */

import type { HopeMapPerson } from '../../data/hopeMap';

interface PersonCardProps {
    person: HopeMapPerson;
    compact?: boolean;
}

export default function PersonCard({ person, compact = false }: PersonCardProps) {
    return (
        <div className={`rounded-xl border border-border bg-card ${compact ? 'p-4' : 'p-5'} transition-all hover:border-input hover:shadow-lg hover:shadow-black/10`}>
            {/* Header */}
            <div className="mb-3 flex items-start gap-3">
                {person.imageUrl ? (
                    <img
                        src={person.imageUrl}
                        alt={person.name}
                        className={`shrink-0 rounded-full object-cover ring-2 ring-border ${compact ? 'h-12 w-12' : 'h-16 w-16'}`}
                    />
                ) : (
                    <div className={`shrink-0 rounded-full bg-muted ring-2 ring-border flex items-center justify-center ${compact ? 'h-12 w-12' : 'h-16 w-16'}`}>
                        <svg className={`text-muted-foreground ${compact ? 'h-6 w-6' : 'h-8 w-8'}`} fill="currentColor" viewBox="0 0 448 512" aria-hidden="true">
                            <path d="M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512H418.3c16.4 0 29.7-13.3 29.7-29.7C448 383.8 368.2 304 269.7 304H178.3z" />
                        </svg>
                    </div>
                )}
                <div className="min-w-0">
                    <h3 className={`font-semibold text-foreground ${compact ? 'text-base' : 'text-lg'}`}>
                        {person.name}
                    </h3>
                    <p className={`font-medium text-muted-foreground ${compact ? 'text-sm' : 'text-base'}`}>
                        {person.organisation}
                    </p>
                    <p className={`italic text-muted-foreground ${compact ? 'text-xs' : 'text-sm'}`}>
                        {person.tagline}
                    </p>
                </div>
            </div>

            {/* Location */}
            <div className="mb-3 flex items-center gap-1.5">
                <svg className="h-3.5 w-3.5 text-muted-foreground" fill="currentColor" viewBox="0 0 384 512" aria-hidden="true">
                    <path d="M215.7 499.2C267 435 384 279.4 384 192C384 86 298 0 192 0S0 86 0 192c0 87.4 117 243 168.3 307.2c12.3 15.3 35.1 15.3 47.4 0zM192 128a64 64 0 1 1 0 128 64 64 0 1 1 0-128z" />
                </svg>
                <span className="text-sm text-muted-foreground">{person.location}</span>
            </div>

            {/* Quote */}
            <blockquote className="mb-4 border-l-2 border-highlight/60 pl-3">
                <p className="text-sm italic text-body">
                    &ldquo;{person.quote}&rdquo;
                </p>
            </blockquote>

            {/* Website Link */}
            <a
                href={person.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-text hover:underline decoration-highlight underline-offset-4 transition-colors"
            >
                Visit website
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 512 512" aria-hidden="true">
                    <path d="M320 0c-17.7 0-32 14.3-32 32s14.3 32 32 32h82.7L201.4 265.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L448 109.3V192c0 17.7 14.3 32 32 32s32-14.3 32-32V32c0-17.7-14.3-32-32-32H320zM80 32C35.8 32 0 67.8 0 112V432c0 44.2 35.8 80 80 80H400c44.2 0 80-35.8 80-80V320c0-17.7-14.3-32-32-32s-32 14.3-32 32V432c0 8.8-7.2 16-16 16H80c-8.8 0-16-7.2-16-16V112c0-8.8 7.2-16 16-16H192c17.7 0 32-14.3 32-32s-14.3-32-32-32H80z" />
                </svg>
            </a>
        </div>
    );
}
