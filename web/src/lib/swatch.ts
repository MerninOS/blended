// Colour swatches for merch and gear. Plain TypeScript with no imports, so
// scripts/check-swatch.mts can test it with plain node.
//
// A value's swatch is, in order: the colour set in Shopify, the colour its name
// stands for (below), then a close crop of that variant's own photo. A name we
// don't know must never show as a plain placeholder: it reads as a real colour.

/** Matched to the product photos where we sell the colour. */
const NAMED: Record<string, string> = {
  black: "#1A1A18", ink: "#1A1A18", white: "#F4F3EF", paper: "#EFEDE6", cream: "#EFE7D6", ivory: "#F3EDDD", ecru: "#EDE4D0", natural: "#E6DCC8",
  beige: "#D9C7A8", sand: "#D2BE98", khaki: "#AE9672", tan: "#B99B6B",
  silver: "#C9C7C2", grey: "#8E8C87", gray: "#8E8C87", charcoal: "#45464A", brown: "#6B4A33", espresso: "#3A2118",
  red: "#CF1D36", fire: "#D92626", scarlet: "#C8202B", maroon: "#5E1F2B", burgundy: "#5E1F2B", vermilion: "#D93D18",
  orange: "#EE8A1E", amber: "#F5A623", gold: "#E0A526", yellow: "#F2C94C",
  green: "#5E7D4E", "dark green": "#234232", forest: "#2B4434", olive: "#6B6B3A", army: "#4C4D34", teal: "#1F7A7A",
  blue: "#2F5D8A", "light blue": "#A9C7E0", royal: "#2C52A4", navy: "#1F2F4A", "dark navy": "#26273F",
  purple: "#5B3F8C", pink: "#E7A1B0",
};

/**
 * The colour a name stands for: the whole name, else its last known part, so
 * "Bright Royal" is royal and "Matte Navy" is navy. Null when nothing is known,
 * or when the name joins two colours ("Black/White").
 */
export function namedColor(name: string): string | null {
  const n = name.trim().toLowerCase();
  if (Object.hasOwn(NAMED, n)) return NAMED[n];
  if (/[/&+,]|\band\b/.test(n)) return null;
  const words = n.split(/[\s-]+/).filter(Boolean);
  for (let end = words.length; end > 0; end--) {
    for (let start = 0; start < end; start++) {
      const part = words.slice(start, end).join(" ");
      if (Object.hasOwn(NAMED, part)) return NAMED[part];
    }
  }
  return null;
}

/** CSS background for a swatch. The crop sits below centre, clear of most prints. */
export function swatchBackground(v: { swatch: string | null; image?: string | null }): string {
  if (v.swatch) return v.swatch;
  if (!v.image) return "var(--surface-sunken)";
  let src = v.image;
  try { const u = new URL(v.image); u.searchParams.set("width", "400"); src = u.href; } catch { /* relative path: use as is */ }
  return `url(${JSON.stringify(src)}) 50% 70% / 500% no-repeat`;
}
