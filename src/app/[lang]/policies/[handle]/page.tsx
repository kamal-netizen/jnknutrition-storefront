import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPolicies } from "@/lib/queries/content";
import type { Policy, ShopPolicies } from "@/lib/queries/content";

export const revalidate = 86400;

// Render on first request, then serve from the ISR cache.
export function generateStaticParams() {
  return [];
}

type Props = {
  params: Promise<{ handle: string }>;
};

const HANDLE_MAP: Record<string, keyof ShopPolicies> = {
  "privacy-policy": "privacyPolicy",
  "refund-policy": "refundPolicy",
  "shipping-policy": "shippingPolicy",
  "terms-of-service": "termsOfService",
};

async function resolvePolicy(handle: string): Promise<Policy | null> {
  const key = HANDLE_MAP[handle];
  if (!key) return null;
  const policies = await getPolicies();
  return policies[key];
}

// The Shopify editor spaces text with `<p>&nbsp;</p>` and `<br>`. Drop the empty
// paragraphs and trailing breaks, and turn a break between two sentences into a
// real gap (browsers ignore margins on `<br>`).
function normalizeSpacing(html: string): string {
  return html
    .replace(/<p\b[^>]*>(?:\s|&nbsp;)*<\/p>/gi, "")
    .replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, (paragraph) =>
      paragraph
        .replace(/(?:<br\b[^>]*>\s*)+(?=<\/p>)/gi, "")
        .replace(/<br\b[^>]*>/gi, '<span class="block h-3"></span>')
    );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const policy = await resolvePolicy(handle);
  if (!policy) return { title: "Policy Not Found" };
  return { title: policy.title };
}

export default async function PolicyPage({ params }: Props) {
  const { handle } = await params;
  const policy = await resolvePolicy(handle);

  if (!policy) notFound();

  return (
    <div dir="auto" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <h1 className="text-4xl md:text-5xl font-black text-[#0B0F14] uppercase tracking-tight mb-8">
        {policy.title}
      </h1>
      <div
        dir="auto"
        className="
          text-[#55637A] leading-relaxed

          [&_p]:mb-5

          [&_h2]:mt-12 [&_h2]:mb-4
          [&_h2]:text-[#0B0F14] [&_h2]:font-black [&_h2]:uppercase [&_h2]:tracking-tight
          [&_h2]:text-xl [&_h2]:md:text-2xl

          [&_h3]:mt-10 [&_h3]:mb-4
          [&_h3]:text-[#0B0F14] [&_h3]:font-bold [&_h3]:text-lg

          [&_h4]:mt-10 [&_h4]:mb-4
          [&_h4]:text-[#0B0F14] [&_h4]:font-bold [&_h4]:text-lg

          [&_strong]:text-[#0B0F14] [&_strong]:font-semibold

          [&_a]:text-[#D4A900] [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4
          [&_a:hover]:text-[#0B0F14] [&_a]:transition-colors

          [&_ul]:my-6 [&_ul]:list-disc [&_ul]:ps-6 [&_ul]:space-y-3
          [&_ol]:my-6 [&_ol]:list-decimal [&_ol]:ps-6 [&_ol]:space-y-3
          [&_li_p]:mb-0

          [&_table]:w-full [&_table]:table-fixed [&_table]:mb-10 [&_table]:border-collapse
          [&_table]:text-sm [&_table]:md:text-base
          [&_td]:py-3 [&_td]:pe-4 [&_td]:text-start [&_td]:align-top
          [&_td]:border-b [&_td]:border-[#F1F5F9]
          [&_td_p]:mb-0
          [&_thead_td]:align-bottom [&_thead_td]:font-black [&_thead_td]:text-[#0B0F14]
          [&_thead_td]:border-b-2 [&_thead_td]:border-[#E2E8F0] [&_thead_td:last-child]:w-1/3

          [&_img]:inline-block [&_img]:size-6
        "
        dangerouslySetInnerHTML={{ __html: normalizeSpacing(policy.body) }}
      />
    </div>
  );
}
