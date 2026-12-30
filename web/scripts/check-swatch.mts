// Merch colour swatches (src/lib/swatch.ts): `npm run check:swatch`. Pure, plain node.
import assert from "node:assert/strict";
import { namedColor, swatchBackground } from "../src/lib/swatch.ts";

// every colour on a live product when this was written
for (const n of ["Black", "White", "Red", "Dark Navy", "Ivory", "Khaki", "Army", "Fire", "Bright Royal"]) assert.ok(namedColor(n), n);

assert.equal(namedColor("Bright Royal"), namedColor("royal"));
assert.equal(namedColor("Royal Caribe"), namedColor("royal"), "a known word anywhere in the name");
assert.equal(namedColor(" Matte Black "), namedColor("black"));
assert.notEqual(namedColor("Dark Navy"), namedColor("navy"), "the longer name wins");
assert.equal(namedColor("Vintage Dark Navy"), namedColor("dark navy"));
assert.equal(namedColor("Atlantic"), null);
assert.equal(namedColor("Black/White"), null, "two colours: show the photo");
assert.equal(namedColor("constructor"), null);
assert.equal(namedColor(""), null);

const image = "https://cdn.shopify.com/a.jpg?v=1&width=1400";
assert.equal(swatchBackground({ swatch: "#123456", image }), "#123456");
assert.equal(swatchBackground({ swatch: null, image }), 'url("https://cdn.shopify.com/a.jpg?v=1&width=400") 50% 70% / 500% no-repeat');
assert.equal(swatchBackground({ swatch: null, image: null }), "var(--surface-sunken)");
console.log("swatch: ok");
