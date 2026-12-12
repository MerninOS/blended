// Shopify product descriptions are free-form HTML from the admin editor (or
// pasted from elsewhere): embedded videos, sizing tables, fixed-width images,
// inline styles. Before rendering one inside the page we
//  - drop <script>, <style> and <link>, which would run or restyle the whole page;
//  - wrap each <table> in a box that scrolls sideways on its own;
//  - wrap each <iframe>/<video>/<embed>/<object> in a box that keeps the
//    embed's aspect ratio (from its width/height attributes, else 16:9) and
//    scales to the column.
// The .rt CSS (shop.css) then caps everything else at the column width.

const dim = (attrs: string, name: string) => {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*["']?(\\d+(?:\\.\\d+)?)(?:px)?["']?`, "i"));
  const n = m ? Number(m[1]) : NaN;
  return n > 0 ? n : null;
};

function wrapEmbed(tag: string, attrs: string, inner: string, close: string) {
  const w = dim(attrs, "width"), h = dim(attrs, "height");
  const ratio = w && h ? `${w} / ${h}` : "16 / 9";
  return `<div class="rt-embed" style="aspect-ratio:${ratio}"><${tag}${attrs}>${inner}${close}</div>`;
}

export function prepareRichText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|link)\b[^>]*\/?>/gi, "")
    .replace(/<table\b/gi, '<div class="rt-table"><table')
    .replace(/<\/table\s*>/gi, "</table></div>")
    .replace(/<(iframe|video|object)\b([^>]*)>([\s\S]*?)(<\/\1\s*>)/gi, (_, tag: string, attrs: string, inner: string, close: string) => wrapEmbed(tag, attrs, inner, close))
    .replace(/<embed\b([^>]*?)\/?>/gi, (_, attrs: string) => wrapEmbed("embed", attrs, "", ""));
}

/** Plain text of an HTML fragment: tags dropped (<br> as a space), common entities decoded, whitespace collapsed. */
export function htmlToText(html: string): string {
  return html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n))).replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").trim();
}

const PARAGRAPH = /<p\b[^>]*>([\s\S]*?)<\/p\s*>/gi;

/** The first <p> in `html` that has any text: its plain text and where it sits. */
export function firstHtmlParagraph(html: string): { text: string; start: number; end: number } | null {
  for (const m of (html ?? "").matchAll(PARAGRAPH)) {
    const text = htmlToText(m[1]);
    if (text) return { text, start: m.index, end: m.index + m[0].length };
  }
  return null;
}

/**
 * The description to show under "Details": `html` without the first paragraph,
 * which is already shown as the blurb under the product name. Empty when
 * nothing is left to show, or when what's left would only repeat the blurb.
 */
export function detailsHtml(html: string, blurb: string): string {
  if (!html) return "";
  const first = firstHtmlParagraph(html);
  const rest = first ? html.slice(0, first.start) + html.slice(first.end) : html;
  const text = htmlToText(rest);
  return text && text !== blurb.trim() ? rest.trim() : "";
}
