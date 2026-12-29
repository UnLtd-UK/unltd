import React, { useSyncExternalStore } from 'react'
import { Sun } from '@phosphor-icons/react/dist/ssr/Sun'
import { Moon } from '@phosphor-icons/react/dist/ssr/Moon'
import { Monitor } from '@phosphor-icons/react/dist/ssr/Monitor'

const OPTIONS = [
    { value: 'light', label: 'Light', Icon: Sun },
    { value: 'dark', label: 'Dark', Icon: Moon },
    { value: 'system', label: 'System', Icon: Monitor },
]

// The theme lives outside React (see ThemeScript.astro), so every toggle on the page shows the same choice
const subscribe = (notify) => {
    window.addEventListener('themechange', notify)
    return () => window.removeEventListener('themechange', notify)
}
const current = () => window.unltdTheme?.get() ?? 'system'

// Light, dark or whatever the visitor's system is. `labels` writes the names out beside the icons.
export default function ThemeToggle({ labels = false, name = 'theme', className = '' }) {
    const choice = useSyncExternalStore(subscribe, current, () => null)

    return (
        <fieldset className={`inline-flex rounded-full bg-muted p-0.5 ring-1 ring-inset ring-border ${className}`}>
            <legend className="sr-only">Colour theme</legend>
            {OPTIONS.map(({ value, label, Icon }) => (
                <label
                    key={value}
                    title={labels ? undefined : label}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-full text-sm font-medium text-muted-foreground transition-colors hover:text-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-ring ${labels ? 'h-9 flex-1 px-3' : 'size-7'}`}
                >
                    <input
                        type="radio"
                        name={name}
                        value={value}
                        checked={choice === value}
                        onChange={() => window.unltdTheme?.set(value)}
                        className="sr-only"
                    />
                    <Icon weight={choice === value ? 'fill' : 'bold'} className="size-4" aria-hidden="true" />
                    <span className={labels ? undefined : 'sr-only'}>{label}</span>
                </label>
            ))}
        </fieldset>
    )
}
