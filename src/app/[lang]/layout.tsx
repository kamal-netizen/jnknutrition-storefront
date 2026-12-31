import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import { Geist, Geist_Mono, Baloo_2 } from "next/font/google";
import "../globals.css";
import { getLocale, LOCALE_CODES } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";
import { LocaleProvider } from "@/lib/locale-context";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BottomNav from "@/components/BottomNav";
import FloatingSearch from "@/components/FloatingSearch";
import { getCollections } from "@/lib/queries/collections";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, SITE_TAGLINE, DEFAULT_KEYWORDS, BUSINESS_LOCALITY, BUSINESS_REGION, BUSINESS_COUNTRY, BUSINESS_PHONE, BUSINESS_STREET_ADDRESS, BUSINESS_POSTAL_CODE, BUSINESS_LATITUDE, BUSINESS_LONGITUDE, BUSINESS_OPENING_HOURS, HAS_LOCAL_BUSINESS_DATA, SOCIAL_PROFILE_URLS, absoluteUrl } from "@/lib/seo";
import WhatsAppButton from "@/components/WhatsAppButton";
import Toaster from "@/components/Toaster";
import NewYearLights from "@/components/NewYearLights";
import Confetti from "@/components/Confetti";
import { isNewYearLive, isNoSameDayLive } from "@/lib/seasonal";
import { isGrenadeOfferLive } from "@/lib/offers";
import OfferStrip from "@/components/OfferStrip";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Only Geist is preloaded. A next/font preload is a High-priority download that
// starts as soon as <head> is parsed, so each one shares the phone's bandwidth
// with the render-blocking stylesheet and the LCP tile. Geist sets the first
// screen; the faces below don't, and their @font-face rules still load them
// whenever text needs them. Dropping those preloads (118 KB down to 29 KB, five
// files down to one) moved the homepage's mobile LCP from 4.53s to 4.25s in
// Lighthouse (median of 5).
//
// Measure font changes on a Linux build: on Windows, `next build` emits no font
// preloads at all — NextFontManifestPlugin matches the loader's module request
// against a forward-slash path, which a Windows path never contains — so a local
// Windows build cannot show the difference.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // No storefront page renders monospace (the one <code> is the account-login
  // configuration warning), so this was 23 KB on every route that never painted.
  preload: false,
});

// Display face for the animated deals wordmark. Self-hosted through next/font
// rather than the Google Fonts @import the handoff CSS shipped with — an
// @import inside a stylesheet is a render-blocking request to a third party,
// which is the one thing the rest of this page has been tuned to avoid.
// Baloo 2 publishes no Arabic subset, so on /ar the wordmark falls through to
// the next family in the stack per glyph — see the [dir="rtl"] rule in
// globals.css, which thins the outline to suit it.
const baloo = Baloo_2({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["800"],
  // Only the homepage deals band uses it, and that band starts below the first
  // screen (~990px down at 1350x940, ~1470px on a phone). Declared here, the
  // preload went out on every route. Unpreloaded, it is requested when the band
  // is first laid out; the size-adjusted fallback keeps the swap from shifting.
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: DEFAULT_KEYWORDS,
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  // Build credit. HTML's own authorship mechanism rather than a rendered
  // element: `authors` emits <meta name="author"> plus <link rel="author">
  // into every page's <head>, which View Source shows and no visitor ever
  // sees. The matching signature block sits at the top of globals.css.
  authors: [{ name: "Mazhar Rony", url: "https://prismal.ae" }],
  creator: "Mazhar Rony — Prismal.ae",
  icons: {
    icon: "/favicon.svg",
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    locale: "en_AE",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export function generateStaticParams() {
  return LOCALE_CODES.map((lang) => ({ lang }));
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}>) {
  const { lang } = await params;

  // `lang` is an internal segment, never typed by a visitor: proxy.ts rewrites
  // un-prefixed URLs under /en-ae and /ar resolves directly. Its matcher skips
  // any path containing a dot, though, so a request like /foo.txt arrives here
  // unrewritten with lang="foo.txt" — and getLocale() falls back to the default
  // locale, which rendered the full homepage at HTTP 200 for every dotted path
  // a crawler or scanner tried (/ads.txt, /llms.txt, /index.php, …). Reject
  // anything that is not a real locale instead.
  if (!LOCALE_CODES.includes(lang)) notFound();

  const locale = getLocale(lang);
  const shopLang = locale.isDefault ? undefined : locale.shopifyLanguage;
  const collections = await getCollections(20, shopLang);
  const dict = getDictionary(locale);
  const newYear = isNewYearLive(locale.code);
  const offerLive = isGrenadeOfferLive();

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl("/logo.svg"),
    description: SITE_DESCRIPTION,
    slogan: SITE_TAGLINE,
    address: {
      "@type": "PostalAddress",
      addressLocality: BUSINESS_LOCALITY,
      addressRegion: BUSINESS_REGION,
      addressCountry: BUSINESS_COUNTRY,
    },
    areaServed: [
      { "@type": "Country", name: "United Arab Emirates" },
      { "@type": "AdministrativeArea", name: "GCC" },
      "Worldwide",
    ],
    knowsAbout: [
      "Genuine sports supplements",
      "Authorised supplement distribution",
      "Wholesale supplement supply",
      "International supplement export",
    ],
    // Links the brand entity to its verified profiles. Omitted entirely until
    // real profile URLs are configured in seo.ts.
    ...(SOCIAL_PROFILE_URLS.length ? { sameAs: SOCIAL_PROFILE_URLS } : {}),
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "sales",
        telephone: "+971556238582",
        areaServed: ["AE", "GCC", "Worldwide"],
        availableLanguage: ["en", "ar"],
      },
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        telephone: "+971556238582",
        areaServed: "AE",
        availableLanguage: ["en", "ar"],
      },
    ],
  };

  // LocalBusiness/Store schema. Street address, geo coordinates and opening
  // hours are only included when real data is configured in seo.ts — this
  // strengthens ranking for local intent ("supplement store dubai", "…near me").
  const storeJsonLd = {
    "@context": "https://schema.org",
    "@type": HAS_LOCAL_BUSINESS_DATA ? ["Store", "LocalBusiness"] : "Store",
    "@id": `${SITE_URL}/#store`,
    name: SITE_NAME,
    url: SITE_URL,
    image: absoluteUrl("/logo.svg"),
    description: SITE_DESCRIPTION,
    telephone: BUSINESS_PHONE,
    priceRange: "$$",
    currenciesAccepted: "AED",
    address: {
      "@type": "PostalAddress",
      ...(BUSINESS_STREET_ADDRESS ? { streetAddress: BUSINESS_STREET_ADDRESS } : {}),
      addressLocality: BUSINESS_LOCALITY,
      addressRegion: BUSINESS_REGION,
      ...(BUSINESS_POSTAL_CODE ? { postalCode: BUSINESS_POSTAL_CODE } : {}),
      addressCountry: BUSINESS_COUNTRY,
    },
    ...(BUSINESS_LATITUDE && BUSINESS_LONGITUDE
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: BUSINESS_LATITUDE,
            longitude: BUSINESS_LONGITUDE,
          },
        }
      : {}),
    ...(BUSINESS_OPENING_HOURS.length
      ? { openingHours: BUSINESS_OPENING_HOURS }
      : {}),
    areaServed: [
      { "@type": "Country", name: "United Arab Emirates" },
      "Worldwide",
    ],
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html
      lang={locale.htmlLang}
      dir={locale.dir}
      className={`${geistSans.variable} ${geistMono.variable} ${baloo.variable} h-full antialiased`}
    >
      <head>
        {/* Google Tag Manager */}
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-KQQ2TB5');`}
        </Script>
      </head>
      <body className="min-h-full flex flex-col bg-white pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-KQQ2TB5"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {/* Google tag (gtag.js) — Google Ads AW-16909357827 */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=AW-16909357827"
          strategy="afterInteractive"
        />
        <Script id="google-gtag" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'AW-16909357827');
          `}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <LocaleProvider code={locale.code} dict={dict}>
          {/* Grenade buy 1 get 1 free, date-gated in lib/offers.ts. It has the top
              of the page to itself: the navy announcement bar is down meanwhile,
              unless it has to say there is no same-day delivery (lib/seasonal.ts). */}
          {offerLive && <OfferStrip />}
          <Header collections={collections} newYear={newYear} announcementBar={!offerLive} noSameDay={isNoSameDayLive()} />
          {/* Gold lights under the header — date-gated in lib/seasonal.ts. */}
          {newYear && <NewYearLights />}
          {/* Confetti over every page, same window. After the header in the
              page, so it falls in front of the sticky header (see Confetti). */}
          {newYear && <Confetti />}
          <main className="flex-1">{children}</main>
          <Footer dict={dict} />
          <BottomNav />
          <FloatingSearch />
          <WhatsAppButton />
          <Toaster />
        </LocaleProvider>
        {/*
          Shipyard first-party analytics. Relative path on purpose: the host
          proxy routes /_sy on this domain to the collector, so this loads from
          our own origin. A plain deferred tag, not next/script — the tracker
          has to patch the History API before client-side routing starts, which
          next/script's post-hydration strategies would miss.
        */}
        <script defer src="/_sy/s.js" />
      </body>
    </html>
  );
}
