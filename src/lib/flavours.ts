/**
 * Flavour icons and per-flavour galleries for the product page.
 *
 * Both read the merchant's English variant names, so on /ar they must be given
 * the English product: about a quarter of the variant names are translated
 * there, while image file names never are.
 */
import type { Product, ProductImage } from "@/lib/queries/products";

// ─── Icons ───────────────────────────────────────────────────────────────────

/**
 * Name → icon in /public/flavours (drawn by scripts/flavour-icons.mjs).
 *
 * Tried in order, and each match is struck out of the name before the next rule
 * runs, so a phrase has to sit above the words it is made of: "blue raspberry"
 * before "raspberry", "peanut butter cookie" before "cookie".
 */
const RULES: [RegExp, string][] = [
  // House names whose words would otherwise mislead
  [/tiger'?s? blood|dragon blood|blood moon( rush)?/, "tigers-blood"],
  [/(miami )?vice( city)?( series)?/, "vice-city"],
  [/snow ?cone|snow burst( treat)?|rainbow ice|shaved ice/, "snow-cone"],
  [/rocket (pop|bomb)|america pop|patriot|bomb ?pop/, "rocket-pop"],
  [/cotton candy/, "cotton-candy"],
  [/peach rings?/, "peach-ring"],
  [/jelly ?beans?/, "jelly-beans"],
  [/blue marshmallow|marshmallow|s'?mores/, "marshmallow"],
  [/gummy( bears?| worms?| blast)?|cherry gum/, "gummy-bear"],
  [/rainbow (fruit )?candy|sour (candy|ball|batch)|candy (crush|burst)|ruby red candy|pixie (dust|stick)|lollipop|sucker/, "candy"],
  [/dreamsicle|orange cream(sicle)?/, "creamsicle"],
  [/popsicle|ice pop|lunar pop|blue (ice|freeze|slush|rush)|arctic blue slush|icy blue storm/, "ice-pop"],
  [/fruity (pebbles|cereal)/, "fruity-cereal"],
  [/cocoa pebbles/, "cocoa-cereal"],

  // Bakes and desserts
  [/birthday cake( pebbles)?|vanilla cake|cupcake|sprinkled/, "birthday-cake"],
  [/strawberry shortcake|cheese ?cake|lemon cake/, "cheesecake"],
  [/red velvet|(german |triple |double )?chocolate (fudge |lava )?cake/, "chocolate-cake"],
  [/(glazed |cream )?do(ugh)?nut/, "donut"],
  [/(triple )?(chocolate )?(fudge )?brownies?( overload)?/, "brownie"],
  [/pancake( ?& ?syrup)?|buttermilk/, "pancakes"],
  [/mint choc(olate)?( ice cream| chip)*/, "mint-chocolate"],
  [/neapolitan( ice cream)?/, "neapolitan"],
  [/rocky road|chocolate ice crea?me?/, "chocolate-ice-cream"],
  [/strawberry ice cream/, "strawberry-ice-cream"],
  [/cookies?,? ?(&|and|n|'n|n')? ?cr[eè]a?me?|ice cream cookies? sandwich( smash)?/, "cookies-cream"],
  [/pb cookie|(peanut butter |chocolate chip |oatmeal chocolate chip |milk ?& ?|chocolate |vanilla )?cookies?( dough)?|snickerdoodle|oatmeal chocolate chip/, "cookie"],

  // Nuts, chocolate, coffee
  [/peanut butter (&|and) jelly|peanut butter jelly/, "jelly"],
  [/((milk |crunchy )?choc(o|olate)? ?(&|and)? ?)?peanut butter( ?(&|and)? ?chocolate| cups?)|(chocolate|choco|choc) peanut( butter)?( pie)?/, "chocolate-peanut-butter"],
  [/peanut( butter)?/, "peanut-butter"],
  [/hazelnut/, "hazelnut"],
  [/pistachio( gelato)?|cardamom/, "pistachio"],
  [/coffee|caf[eé]( brazil)?|mocha|cappuc+ino|latte|frappe|macchiato|cold brew|dunkin/, "coffee"],
  [/caramel|toffee/, "caramel"],
  [/cinnamon|churro/, "cinnamon"],
  [/white choco(late)?/, "white-chocolate"],
  [/choco?(late)?|cocoa|fudge|hershey'?s/, "chocolate"],
  [/vanilla( bean)?( ice crea?me?| milk ?shake)?|vanilla soft serve ice ?cream/, "vanilla"],
  [/milk ?shake/, "milkshake"],
  [/sherbert|ice cream/, "ice-cream"],

  // Drinks
  [/pink lemonade/, "pink-lemonade"],
  [/blue(berry| raspberry| razz)? lemonade/, "blue-lemonade"],
  [/lemonade/, "lemonade"],
  [/iced? tea|sweet tea|texas tea/, "iced-tea"],
  [/\bcola\b/, "cola"],
  [/margarita|mojito/, "margarita"],
  [/pi[nñ]a (colada|coco)|tropic(al)?( (fruit )?punch| fruit| thunder(burst)?| vibes?| storm| sunrise| cyclone| ice)?|jungle juice|paradise|maui twist|baja/, "tropical"],
  [/(fruit|party|furious|pregame|outdoor|sucker|pv) ?punch|punch( storm| party)?|fruit (fusion|frenzy)|club mix/, "fruit-punch"],

  // Fruit
  [/(sour |icy )?blu[er] (raspberry|raz+)|razzle/, "blue-raspberry"],
  [/blackberry|vimto|forest fruit( frenzy)?|a[cç]ai( berry)?/, "blackberry"],
  [/raspberry/, "raspberry"],
  [/blueberry/, "blueberry"],
  [/strawberr(y|ies)/, "strawberry"],
  [/(mix(ed)? |wild )?berr(y|ies)/, "mixed-berry"],
  [/white grape/, "white-grape"],
  [/grape(zilla)?|raisin/, "grape"],
  [/blood orange/, "blood-orange"],
  [/lemon[ -]?lime|citrus( lime| twist)?/, "lemon-lime"],
  [/orange|mandarin|tangerine/, "orange"],
  [/lemon/, "lemon"],
  [/lime/, "lime"],
  [/pineapple/, "pineapple"],
  [/apple/, "green-apple"],
  [/pear/, "pear"],
  [/white cherry/, "white-cherry"],
  [/cherry/, "cherry"],
  [/peach/, "peach"],
  [/mango/, "mango"],
  [/kiwi/, "kiwi"],
  [/watermelon/, "watermelon"],
  [/melon/, "melon"],
  [/coco(nut)?/, "coconut"],
  [/banana/, "banana"],
  [/passion ?(fruit)?/, "passion-fruit"],
  [/dragon ?fruit/, "dragon-fruit"],
  [/guava/, "guava"],
  [/plum/, "plum"],

  // Everything else that names something drawable
  [/mint/, "mint"],
  [/scramble|omelet/, "egg"],
  [/cheddar|cheese/, "cheese"],
  [/thunder|energy|v-trigger|rgb fuel|zesty zing/, "energy"],
  [/unflavou?red|natural/, "unflavoured"],
  [/\bice\b|\bicy\b|frost(bite)?|arctic/, "ice"],
];

const FALLBACK = "splash";

/** Up to two icons for a flavour name, in the order the name mentions them. */
export function flavourIcons(name: string): string[] {
  let rest = name.toLowerCase().replace(/’/g, "'").replace(/\s+/g, " ");
  const hits: { at: number; icon: string }[] = [];
  for (const [pattern, icon] of RULES) {
    const m = pattern.exec(rest);
    if (!m) continue;
    // "Icy Blue Razz" is a blue raspberry, not a blue raspberry and an ice cube.
    if ((icon === "ice" || icon === "energy") && hits.length > 0) continue;
    rest = rest.slice(0, m.index) + "#".repeat(m[0].length) + rest.slice(m.index + m[0].length);
    if (!hits.some((h) => h.icon === icon)) hits.push({ at: m.index, icon });
  }
  return hits.sort((a, b) => a.at - b.at).slice(0, 2).map((h) => h.icon);
}

/** An amount or a clothing size, which a merchant may keep under any option name. */
const MEASURE =
  /^\W*(\d[\d.+]*\s*(lbs?|kg|gm?|mg|ml|oz|caps(ules?)?|tab(let)?s?|softgels?|count|packs?|servings?)?\.?|\d*x*[sml]|flex \d+ packs)\W*$/i;

// ─── Galleries ───────────────────────────────────────────────────────────────

const base = (url: string) => url.split("?")[0];
/**
 * Letters only, so MELON_BLAST, MelonBlast and melon-blast all read the same.
 * Pineapple is respelled because an "apple" would otherwise be found in it.
 */
const letters = (s: string) =>
  s.toLowerCase().replace(/[^a-z]/g, "").replace(/pineapple/g, "ananas");
const fileName = (url: string) => letters(base(url).split("/").pop() ?? "");

/**
 * Which variant images each gallery image belongs to; null = shared by all.
 *
 * Shopify has no such field, so this only claims what the data proves, and an
 * image that proves nothing stays visible under every flavour. In order:
 *  1. it is a variant's own image;
 *  2. the gallery is laid out in even runs, one per variant image (front, side,
 *     facts, front, side, facts…);
 *  3. its file name carries one flavour's full name, or a word of it that also
 *     names that flavour's own photo. Neither counts when it is in another
 *     flavour's photo too: some uploads put the first flavour on every file.
 *
 * Owners are the variant image's URL rather than a variant, because variants
 * can share one.
 */
function imageOwners(product: Product): (string | null)[] {
  const urls = product.images.edges.map((e) => base(e.node.url));
  const variants = product.variants.edges.map((e) => e.node);
  const starts = [
    ...new Set(variants.map((v) => (v.image ? urls.indexOf(base(v.image.url)) : -1))),
  ]
    .filter((i) => i >= 0)
    .sort((a, b) => a - b);
  if (starts.length < 2) return urls.map(() => null);

  const run = urls.length / starts.length;
  const even = run > 1 && starts.every((start, i) => start === i * run);
  if (even) return urls.map((_, i) => urls[starts[Math.floor(i / run)]]);

  // The words that tell each variant's own photo from the others' photos.
  const marks = new Map<string, { full: string[]; words: string[] }>();
  for (const v of variants) {
    const own = v.image && base(v.image.url);
    if (!own) continue;
    const others = starts.map((i) => urls[i]).filter((url) => url !== own).map(fileName);
    const unique = (w: string) => w.length >= 4 && !others.some((o) => o.includes(w));
    const mark = marks.get(own) ?? { full: [], words: [] };
    mark.full.push(...[letters(v.title)].filter(unique));
    mark.words.push(
      ...v.title
        .split(/[^a-z]+/i)
        .map(letters)
        .filter((w) => unique(w) && fileName(own).includes(w))
    );
    marks.set(own, mark);
  }

  return urls.map((url, i) => {
    if (starts.includes(i)) return url;
    const file = fileName(url);
    const claims = (by: "full" | "words") =>
      [...marks].filter(([, m]) => m[by].some((w) => file.includes(w))).map(([own]) => own);
    const full = claims("full");
    const found = full.length > 0 ? full : claims("words");
    return found.length === 1 ? found[0] : null;
  });
}

// ─── Per-variant view ────────────────────────────────────────────────────────

export type VariantMedia = { icons: string[]; images: ProductImage[] };

/**
 * Icons and gallery for every variant, by variant id.
 *
 * `source` is the same product in English; `product` supplies the localized alt
 * texts that are shown.
 */
export function variantMedia(product: Product, source: Product): Record<string, VariantMedia> {
  const images = product.images.edges.map((e) => e.node);
  const owners = imageOwners(source);
  const ownerOf = new Map(source.images.edges.map((e, i) => [base(e.node.url), owners[i]]));
  const english = new Map(source.variants.edges.map((e) => [e.node.id, e.node]));

  const icons = new Map<string, string[]>();
  for (const [id, v] of english) {
    const flavour = v.selectedOptions.find(
      (o) => !/^(title|colou?r|design)$/i.test(o.name.trim()) && !MEASURE.test(o.value)
    );
    if (!flavour) continue;
    const found = flavourIcons(flavour.value);
    if (found.length > 0) icons.set(id, found);
    else if (/flavou?r/i.test(flavour.name)) icons.set(id, [FALLBACK]);
  }

  return Object.fromEntries(
    product.variants.edges.map(({ node: v }) => {
      const own = v.image && base(v.image.url);
      const mine = images.filter((img) => {
        const owner = ownerOf.get(base(img.url)) ?? null;
        return owner === null || owner === own;
      });
      // The flavour's own shot leads; shared images follow in gallery order.
      const lead = own ? (mine.find((img) => base(img.url) === own) ?? v.image) : null;
      const gallery = !own
        ? images
        : [lead!, ...mine.filter((img) => base(img.url) !== own)];
      return [v.id, { icons: icons.get(v.id) ?? [], images: gallery }];
    })
  );
}
