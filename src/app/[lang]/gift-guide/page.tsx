import type { Metadata } from "next";
import Link from "@/components/LocaleLink";
import { ChevronRight } from "lucide-react";
import { redirect } from "next/navigation";
import SectionStrip from "@/components/home/SectionStrip";
import Image from "next/image";
import { getCollection } from "@/lib/queries/collections";
import { getProducts } from "@/lib/queries/products";
import type { ProductCardData } from "@/lib/queries/products";
import { absoluteUrl } from "@/lib/seo";
import { getLocale, localizePath, hreflangAlternates } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";
import { festiveAct, FESTIVE_HERO, GIFT_GUIDE_PATH } from "@/lib/seasonal";
import { notAdHidden } from "@/lib/ad-landing";

// Same schedule as the homepage, so the page opens, switches act and closes
// with the festive window (lib/seasonal.ts) within half an hour.
export const revalidate = 1800;

type PageProps = { params: Promise<{ lang: string }> };

type LaneKey = keyof ReturnType<typeof getDictionary>["festive"]["lanes"];

// Each lane is a collection the store already keeps, except "under AED 100",
// which is a catalog search by price. No lane carries a discount.
const LANES: { key: LaneKey; handle?: string; href: string }[] = [
  { key: "lifter", handle: "whey-protein", href: "/collections/whey-protein" },
  { key: "strength", handle: "creatine", href: "/collections/creatine" },
  { key: "early", handle: "pre-workouts", href: "/collections/pre-workouts" },
  { key: "wellness", handle: "health-wellness", href: "/collections/health-wellness" },
  { key: "plant", handle: "vegan-protein", href: "/collections/vegan-protein" },
  { key: "under100", href: "/products" },
  { key: "fillers", handle: "accessories", href: "/collections/accessories" },
];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  const locale = getLocale(lang);
  const f = getDictionary(locale).festive;
  const url = localizePath(GIFT_GUIDE_PATH, locale);
  return {
    title: f.metaTitle,
    description: f.metaDescription,
    alternates: { canonical: url, languages: hreflangAlternates(GIFT_GUIDE_PATH) },
    openGraph: { type: "website", title: f.metaTitle, description: f.metaDescription, url },
  };
}

/**
 * The festive gift guide: the act's hero artwork as its header,
 * then a row of products per kind of person to buy for. It says "gift guide"
 * through Christmas and "start 2027 strong" for the new year; outside the
 * window it hands over to Today's Deals.
 */
export default async function GiftGuidePage({ params }: PageProps) {
  const { lang } = await params;
  const locale = getLocale(lang);
  const act = festiveAct(locale.code);
  if (!act) {
    redirect(localizePath("/collections/today-deals", locale));
  }

  const dict = getDictionary(locale);
  const f = dict.festive;
  const language = locale.isDefault ? undefined : locale.shopifyLanguage;

  const rows = await Promise.all(
    LANES.map(async (lane): Promise<ProductCardData[]> => {
      if (lane.handle) {
        const c = await getCollection(lane.handle, {
          first: 10,
          filters: [{ available: true }],
          language,
        });
        return c?.products.edges.map((e) => e.node) ?? [];
      }
      const all = await getProducts({
        first: 10,
        sortKey: "BEST_SELLING",
        query: "available_for_sale:true AND variants.price:<=100",
        language,
      });
      return all.edges.map((e) => e.node);
    })
  );

  const title = act === "christmas" ? f.giftGuideTitle : f.newYearGuideTitle;
  const hero = FESTIVE_HERO[act];

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: dict.common.home, item: absoluteUrl(localizePath("/", locale)) },
      {
        "@type": "ListItem",
        position: 2,
        name: f.giftGuideBreadcrumb,
        item: absoluteUrl(localizePath(GIFT_GUIDE_PATH, locale)),
      },
    ],
  };

  return (
    <div className="pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-12">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[#55637A]"
        >
          <Link href="/" className="transition-colors hover:text-[#0B0F14]">
            {dict.common.home}
          </Link>
          <ChevronRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
          <span className="text-[#0B0F14]">{f.giftGuideBreadcrumb}</span>
        </nav>

        {/* The page's header is the act's hero artwork, 1920 × 640 (3:1),
            framed like the homepage hero, as the Diwali offers page did. The
            heading stays in the markup for screen readers and search, but is
            not drawn a second time under artwork that already shows it. The
            first thing on the page, so it preloads. */}
        <h1 className="sr-only">{title}</h1>
        <div className="rounded-2xl border border-[#E7ECF2] p-1 shadow-[0_12px_32px_-16px_rgba(11,15,20,0.25)]">
          <div className="relative aspect-[3/1] overflow-hidden rounded-xl bg-[#0B0F14]">
            <Image
              src={locale.code === "ar" ? hero.ar : hero.en}
              alt={act === "christmas" ? dict.home.heroAltFestive : dict.home.heroAltNewYear}
              fill
              preload
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover"
            />
          </div>
        </div>
      </div>

      {LANES.map((lane, i) => (
        <SectionStrip
          key={lane.key}
          title={f.lanes[lane.key]}
          href={lane.href}
          products={rows[i].filter((p) => p.availableForSale && notAdHidden(p))}
          ctaLabel={dict.common.viewAll}
          tone={i % 2 ? "muted" : "default"}
        />
      ))}
    </div>
  );
}
