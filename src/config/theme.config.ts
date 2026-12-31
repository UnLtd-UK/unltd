/**
 * Whether visitors can choose between light and dark.
 *
 * Off, every page is dark whatever the visitor's system is set to, and nothing about it shows. On, the light, dark or
 * system choice appears in the header and the mobile menu (components/ui/ThemeToggle.jsx), and a page follows the
 * visitor's system until they choose (components/ThemeScript.astro).
 *
 * The colours of both are in styles/theme.css.
 */
export const THEME_CHOICE_ENABLED: boolean = false;
