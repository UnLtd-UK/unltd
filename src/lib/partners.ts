/** An organisation taking part in a programme, from its "Organisations" field. */
export interface Partner {
  name: string;
  /** Root-relative URL of the logo, or null when the organisation has none. */
  logo: { src: string; width: number | null; height: number | null } | null;
}

// EmDash stores a media field as { width, height, meta: { storageKey } } and
// serves the file from /_emdash/api/media/file/<storageKey>.
export const toPartner = ({ data: d }: { data: Record<string, any> }): Partner | null => {
  const name = String(d.title ?? "").trim();
  if (!name) return null;
  const storageKey = d.logo?.meta?.storageKey;
  return {
    name,
    logo: storageKey
      ? { src: `/_emdash/api/media/file/${storageKey}`, width: d.logo.width ?? null, height: d.logo.height ?? null }
      : null,
  };
};
