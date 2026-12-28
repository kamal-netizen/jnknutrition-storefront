import type { NextConfig } from "next";
import { LEGACY_URL_REDIRECTS } from "./src/lib/legacy-url-redirects";

// ─── Legacy Shopify URL map ───────────────────────────────────────────────────
// The old Shopify storefront is still all over Google's index and external
// links, in three shapes this app doesn't serve:
//
//   1. nested product URLs   /collections/<collection>/products/<handle>
//   2. Shopify Markets       /en-bh/…  /ar-qa/…  (one prefix per country)
//   3. both at once          /en-qa/collections/vendors/products/<handle>
//
// Every one of them currently returns 404 while the same product answers 200 at
// its flat URL, so the ranking those pages earned is being thrown away. These
// run at routing step 2 — before the proxy — so a redirect costs no function
// invocation, unlike the 404 render it replaces.
//
// Shape 3 resolves in two hops: the market rule strips the prefix, the client
// re-requests, and the nested rule (or its /ar twin) finishes the job.

/** Markets the Shopify store published. Arabic ones land on /ar, English at root. */
const AR_MARKETS = "ar-ae|ar-sa|ar-qa|ar-bh|ar-kw|ar-om";
const EN_MARKETS = "en-sa|en-qa|en-bh|en-kw|en-om";

const nextConfig: NextConfig = {
  // Serves app/global-not-found.tsx for URLs that match no route. Without it
  // those fall through to Next's built-in black-and-white 404, because this
  // app's root layout sits under the dynamic app/[lang] segment and an
  // unmatched path never reaches it.
  experimental: {
    globalNotFound: true,
    // Marks this app as kept on the security track by `next upgrade
    // --agent=security` (set by the 16.4.4 → 16.4.6 advisory upgrade).
    agentUpgrade: "security",
    // `turbopackServerFastRefresh: false` used to sit here. On Next 16.2.9
    // Turbopack's server-side Fast Refresh subscribed to a per-chunk HMR event
    // stream that re-emitted an identical "issues" event for every server
    // chunk in a tight loop: `next dev` rendered the homepage in 15 minutes,
    // pinned ~13 cores and grew past 16 GB. 16.4.4 replaced that subscription
    // with an on-demand pull (`getServerHmrUpdate` in
    // next/dist/server/dev/hot-reloader-turbopack.js) that drops `issues`
    // outright, and re-testing on 16.4.4 with the switch removed — four starts
    // against a persisted .next/dev cache, three live server-file edits — gave
    // 2.3–2.9 s first homepage loads, 1.1–1.3 s after, a flat 0.12 GB heap and
    // 0.0 s CPU over idle 5 s windows, the same as with the switch on. If
    // `next dev` ever pins the CPU again, put it back (it is the same switch
    // as the CLI's `--no-server-fast-refresh`).
  },
  // These lived in vercel.json until the move to Shipyard, which does not read
  // that file — verified on production, where /feature image/whey.webp came
  // back `Cache-Control: public, max-age=0` against the year-long immutable
  // rule vercel.json declares. Every banner and brand logo was revalidating on
  // each page load. headers() is framework-level, so it survives the next
  // platform move too.
  //
  // Security headers are deliberately NOT restated here: Shipyard already sets
  // HSTS, X-Content-Type-Options, X-Frame-Options and X-XSS-Protection at its
  // edge, and duplicating them risks two conflicting values on one response.
  async headers() {
    // Fingerprinted or content-stable asset directories. Replacing an image
    // means replacing the filename — these are cached for a year.
    // `source` is matched against the raw request path, so the directory with a
    // space in its name has to be listed percent-encoded — "/feature image"
    // never matches an incoming "/feature%20image/whey.webp". Both spellings are
    // listed so a hand-typed URL is covered too.
    const IMMUTABLE_ASSET_DIRS = [
      "/banners",
      "/blog-image",
      "/BRAND",
      "/feature image",
      "/feature%20image",
      // Seasonal stylesheets, named per festival and year (lib/seasonal.ts).
      "/seasonal",
    ];

    return [
      ...IMMUTABLE_ASSET_DIRS.map((dir) => ({
        source: `${dir}/:path*`,
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      })),
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      // Account pages carry customer data. The route is dynamic so Next already
      // sends no-store, but this covers every locale prefix explicitly rather
      // than relying on that — vercel.json only ever listed /account and
      // /ar/account, and would have missed any locale added later.
      {
        source: "/:locale(ar|en-sa|ar-sa)?/account/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, private" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // The Diwali 2026 offers page is gone; its links (hero, ads, shares) land
      // on Today's Deals. Temporary, so browsers don't cache it and the path
      // stays free for a future campaign.
      {
        source: "/diwali-offers",
        destination: "/collections/today-deals",
        permanent: false,
      },
      {
        source: "/ar/diwali-offers",
        destination: "/ar/collections/today-deals",
        permanent: false,
      },
      // The Christmas gift guide (16–28 Dec 2026) is gone too. It gathered
      // products from across the store at full price, so its links land on the
      // whole catalog rather than on the deals.
      {
        source: "/gift-guide",
        destination: "/products",
        permanent: false,
      },
      {
        source: "/ar/gift-guide",
        destination: "/ar/products",
        permanent: false,
      },
      // Shopify's nested product URL → the flat one this app serves.
      {
        source: "/collections/:collection/products/:handle",
        destination: "/products/:handle",
        permanent: true,
      },
      {
        source: "/ar/collections/:collection/products/:handle",
        destination: "/ar/products/:handle",
        permanent: true,
      },
      // Old Markets country prefixes. AE is this store's home market, so its
      // English pages are the un-prefixed ones.
      {
        source: `/:market(${AR_MARKETS})/:path*`,
        destination: "/ar/:path*",
        permanent: true,
      },
      // Bare English market root, matched before the wildcard below: with an
      // empty `:path*` the wildcard destination collapses to an empty Location
      // header, which is a broken redirect rather than a trip to the homepage.
      {
        source: `/:market(${EN_MARKETS})`,
        destination: "/",
        permanent: true,
      },
      {
        source: `/:market(${EN_MARKETS})/:path*`,
        destination: "/:path*",
        permanent: true,
      },
      // Internal locale segment leaking into a public Arabic URL.
      {
        source: "/ar/en-ae/:path*",
        destination: "/ar/:path*",
        permanent: true,
      },
      // ─── Duplicate About/Contact ─────────────────────────────────────────
      // Two pages exist for each: this app's own route (/pages/about,
      // /pages/contact) and the Shopify CMS handle it also serves through
      // pages/[handle] (/pages/about-us, /pages/contact-us). Google indexed
      // both and split them — in the 28 days to 2026-09-22, about took 862
      // impressions at position 2.5 and 227 at 4.3, contact took 1,036 at 3.9
      // — while the CMS twin, which is the one ranking, renders raw Shopify
      // body HTML with no address, no hours and no contact form. Folding the
      // twin into the real page consolidates the ranking onto the better
      // document; their metadata is written for that traffic in
      // app/[lang]/pages/{about,contact}/page.tsx.
      ...["about", "contact"].flatMap((slug) => [
        { source: `/pages/${slug}-us`, destination: `/pages/${slug}`, permanent: true },
        {
          source: `/ar/pages/${slug}-us`,
          destination: `/ar/pages/${slug}`,
          permanent: true,
        },
      ]),
      // ─── Duplicate policy pages ──────────────────────────────────────────
      // Shopify holds each policy twice: the store policy served at
      // /policies/<handle>, which checkout and the footer use, and an older CMS
      // page that pages/[handle] would also serve. The CMS copies went stale —
      // the shipping one still quoted free delivery over AED 100 and a AED 10
      // fee in December 2026 — so only the store policy is served.
      ...[
        ["shipping-policy", "shipping-policy"],
        ["return-policy", "refund-policy"],
        ["privacy-policy", "privacy-policy"],
        ["terms-of-service", "terms-of-service"],
      ].flatMap(([page, policy]) => [
        { source: `/pages/${page}`, destination: `/policies/${policy}`, permanent: true },
        {
          source: `/ar/pages/${page}`,
          destination: `/ar/policies/${policy}`,
          permanent: true,
        },
      ]),
      // ─── Dead product and collection handles ─────────────────────────────
      // Renamed or delisted in Shopify, still ranked in Google, all 404 until
      // now — see src/lib/legacy-url-redirects.ts for how the list was built
      // and why some entries land on a shelf rather than a product. The /ar
      // twin matters as much as the English rule: Arabic product URLs carry
      // the same handles, so the same renames killed both.
      ...LEGACY_URL_REDIRECTS.flatMap(([from, to]) => [
        { source: from, destination: to, permanent: true },
        { source: `/ar${from}`, destination: `/ar${to}`, permanent: true },
      ]),
      // ─── Renamed local images ────────────────────────────────────────────
      // `next start` finds a public file by its name run through
      // encodeURIComponent, so `&` matches only as %26 and `( ) '` only
      // literally: the FIT & LEAN logo (browsers send the `&` raw) and this
      // blog image (lib/news.ts had it pre-encoded as %28 %29 %27) both 404'd.
      // Each was renamed to [a-z0-9-]. This one was also the article's
      // og:image and JSON-LD image, so its old URL may sit in Google Images
      // and link-preview caches. `source` is matched against the raw request
      // path, hence the encoded spelling.
      {
        source:
          "/blog-image/Pre-Workout%20Ingredients%20That%20Actually%20Work%20%28And%20Ones%20That%20Don%27t%29.webp",
        destination: "/blog-image/pre-workout-ingredients-that-work.webp",
        permanent: true,
      },
    ];
  },
  images: {
    // Optimization is delegated to Shopify's CDN rather than done here — see
    // src/lib/shopify-image-loader.ts for why. `unoptimized: true` used to sit
    // in this block, which suppressed srcset generation entirely and shipped
    // 2000x2000 originals into 254px product tiles.
    //
    // With a custom loader Next never touches the bytes, so `remotePatterns`
    // and `formats` no longer gate anything; remotePatterns stays as the record
    // of which host is expected, and so it is already correct if this ever
    // moves back to the built-in optimizer.
    loader: "custom",
    loaderFile: "./src/lib/shopify-image-loader.ts",
    // Trimmed from Next's defaults. Every candidate width becomes another full
    // Shopify CDN URL in each `srcset`, and the homepage carries ~190 of them;
    // the default ladder emitted ten candidates per image, half of them wider
    // than anything this layout can display. 512 is here specifically for a
    // ~254px product tile on a 2x screen, which would otherwise round up to 640,
    // and 384 for the same tile at the 1.75x DPR PageSpeed's Moto G Power
    // emulates, which was landing on 512 for a slot needing 360. 320 is for the
    // phone product card itself — ~180px wide, so ~318 at 1.75x — which had
    // nothing between 256 and 384 and so downloaded 384 (Lighthouse's "Improve
    // image delivery" listed every visible card). It also catches the ~320px
    // desktop card at 1x.
    deviceSizes: [640, 828, 1080, 1920],
    imageSizes: [64, 128, 256, 320, 384, 512],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
