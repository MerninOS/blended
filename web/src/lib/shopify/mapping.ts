import type { GreenLot, Notes, ProductSeo, ShopSizeId, StockCoffee } from "@/lib/domain/types";
import { parseReviews } from "@/lib/domain/coffee";
import { htmlToText, prepareRichText } from "@/lib/rich-text";

// ---------- legacy green_lot metaobject -> GreenLot (migration only) ----------

export type MetaField = { key: string; value: string | null; reference?: { image?: { url: string } | null } | null };

const num = (v: string | null | undefined, d: number | null = null) => {
  if (v == null || v === "") return d;
  const n = Number(v); return isNaN(n) ? d : n;
};
const json = <T,>(v: string | null | undefined, d: T): T => { try { return v ? JSON.parse(v) as T : d; } catch { return d; } };

export function lotFromFields(node: { id: string; handle: string; fields: MetaField[]; capabilities?: { publishable?: { status: string } | null } | null }): GreenLot {
  const f = Object.fromEntries(node.fields.map((x) => [x.key, x]));
  const val = (k: string) => f[k]?.value ?? null;
  const kind = val("kind");
  return {
    id: node.handle,
    gid: node.id,
    name: val("name") || node.handle,
    origin: val("origin") || "",
    lot: val("lot_code") || "",
    process: val("process") || "Washed",
    roast: num(val("roast_level"), 3)!,
    price: num(val("green_price"), 0)!,
    wholesale: num(val("wholesale_price")),
    retail: num(val("retail_price")),
    avail: num(val("on_hand_lb"), 0)!,
    minG: num(val("min_grams")),
    kind: kind === "limited" || kind === "soon" ? kind : "anchor",
    tag: val("badge") || null,
    listed: node.capabilities?.publishable ? node.capabilities.publishable.status === "ACTIVE" : true,
    notes: json<Notes>(val("tasting_notes"), {}),
    image: f.image?.reference?.image?.url ?? null,
    reviews: parseReviews(val("reviews")),
  };
}

// ---------- product -> StockCoffee ----------
export const sizeFromOption = (v: string): ShopSizeId | null => {
  const t = v.toLowerCase().replace(/\s+/g, "");
  if (/^8oz/.test(t) || t === "0.5lb" || t === "½lb") return "8oz";
  if (/^1lb/.test(t) || t === "16oz") return "1lb";
  if (/^2lb/.test(t)) return "2lb";
  if (/^5lb/.test(t)) return "5lb";
  return null;
};

type MF = { value: string } | null;
export type SfProduct = {
  id: string; handle: string; title: string; description: string;
  descriptionHtml?: string; seo?: { title: string | null; description: string | null } | null;
  featuredImage: { url: string } | null;
  variants: { nodes: { id: string; availableForSale: boolean; price: { amount: string }; selectedOptions: { name: string; value: string }[] }[] };
  roast: MF; notes: MF; reviews: MF; wholesale: MF; subtitle: MF; lead: MF; availability: MF; badge: MF;
  images?: { nodes: { url: string; altText: string | null }[] };
  kind?: MF; process?: MF; tasting?: MF; farm?: MF; producer?: MF; altitude?: MF; varietal?: MF; harvest?: MF; story?: MF; recipe?: MF;
};

/** A list metafield (JSON array) or plain text split on commas / slashes / new lines. */
const words = (v: string | undefined) => {
  if (!v) return undefined;
  try { const j = JSON.parse(v); if (Array.isArray(j)) return j.map(String).filter(Boolean); } catch { /* plain text */ }
  const out = v.split(/\s*(?:,|\/|\n)\s*/).map((x) => x.trim()).filter(Boolean);
  return out.length ? out : undefined;
};
const txt = (m: MF | undefined) => m?.value?.trim() || undefined;
/** "Single origin · Colombia · Huila" → kind + "Colombia · Huila". */
export function subParts(sub: string): { kind: "single" | "blend"; origin: string } {
  const parts = sub.split(/\s*·\s*/).filter(Boolean);
  const blend = /blend/i.test(parts[0] ?? "");
  const lead = /^(single origin|house blend|blend|co-?ferment|decaf)$/i.test(parts[0] ?? "");
  return { kind: blend ? "blend" : "single", origin: (lead ? parts.slice(1) : parts).join(" · ") };
}

/** Shopify's search listing fields, trimmed; blank counts as not set. */
export const cleanSeo = (s: { title: string | null; description: string | null } | null | undefined): ProductSeo => ({
  title: s?.title?.trim() || null, description: s?.description?.trim() || null,
});

/**
 * The first paragraph of a product description: the first non-empty <p> of the
 * HTML when there is one (Shopify's plain `description` is a single line, so
 * paragraph breaks only survive in the HTML), else the plain text up to the
 * first blank line, the split merch uses.
 */
export function firstParagraph(description: string, html?: string): string {
  for (const m of (html ?? "").matchAll(/<p\b[^>]*>([\s\S]*?)<\/p\s*>/gi)) {
    const t = htmlToText(m[1]);
    if (t) return t;
  }
  return description.split(/\n\s*\n/)[0]?.trim() ?? "";
}

export function stockFromProduct(p: SfProduct): StockCoffee {
  const variants: StockCoffee["variants"] = {};
  for (const v of p.variants.nodes) {
    const opt = v.selectedOptions.find((o) => /size|weight/i.test(o.name)) ?? v.selectedOptions[0];
    const id = opt && sizeFromOption(opt.value);
    if (id) variants[id] = { id: v.id, price: Number(v.price.amount), available: v.availableForSale };
  }
  return {
    id: p.handle, gid: p.id, name: p.title,
    sub: p.subtitle?.value || "",
    roast: num(p.roast?.value, 3)!,
    price: num(p.wholesale?.value, 0)!,
    retail: variants["1lb"] ? variants["1lb"].price : null,
    variants,
    lead: p.lead?.value || "Ships in 2 days",
    avail: p.availability?.value || "",
    tag: p.badge?.value || null,
    notes: json<Notes>(p.notes?.value, {}),
    blurb: firstParagraph(p.description, p.descriptionHtml),
    descriptionHtml: prepareRichText(p.descriptionHtml ?? ""),
    seo: cleanSeo(p.seo),
    image: p.featuredImage?.url ?? null,
    reviews: parseReviews(p.reviews?.value),
    kind: (txt(p.kind)?.toLowerCase().startsWith("blend") ? "blend" : txt(p.kind) ? "single" : undefined) ?? subParts(p.subtitle?.value || "").kind,
    origin: subParts(p.subtitle?.value || "").origin || undefined,
    process: txt(p.process), tasting: words(p.tasting?.value), farm: txt(p.farm), producer: txt(p.producer),
    altitude: txt(p.altitude), varietal: txt(p.varietal), harvest: txt(p.harvest), story: txt(p.story), recipe: txt(p.recipe),
    images: p.images?.nodes.map((i) => ({ url: i.url, alt: i.altText || p.title })),
  };
}
