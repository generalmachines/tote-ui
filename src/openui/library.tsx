import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { useState } from "react";
import { z } from "zod/v4";
import { CatalogTable } from "../components/catalog-table.js";
import { DealGauge } from "../components/deal-gauge.js";
import { FollowUpChips } from "../components/follow-up-chips.js";
import { GalleryGrid } from "../components/gallery-grid.js";
import { PolicyCitation } from "../components/policy-citation.js";
import {
  MissingFact,
  PriceDisplay,
  ProductPhoto,
  VariantBuyBar,
} from "../components/primitives.js";
import { ProductPick } from "../components/product-pick.js";
import { SeatMap } from "../components/seat-map.js";
import { SizeAdvisor } from "../components/size-advisor.js";
import { SpecSheet } from "../components/spec-sheet.js";
import { TimeSlots } from "../components/time-slots.js";
import { VisualCompareMatrix } from "../components/visual-compare-matrix.js";
import { useCommerce } from "../context/commerce-context.js";
import { labelOf, readAttr, type SpecShow } from "../lib/values.js";
import type { CommerceProduct, SpecRowConfig } from "../types/commerce.js";

const SHOW_ENUM = ["text", "bar", "stars", "chips", "swatch", "check"] as const;

function parseSpecRows(raw: unknown): SpecRowConfig[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry): SpecRowConfig[] => {
    if (typeof entry === "string" && entry) {
      return [{ key: entry, label: labelOf(entry) }];
    }
    const p = (
      entry as {
        props?: { key?: unknown; label?: unknown; show?: unknown; better?: unknown };
      } | null
    )?.props;
    if (!p || typeof p.key !== "string" || !p.key) return [];
    return [
      {
        key: p.key,
        label: typeof p.label === "string" && p.label ? p.label : labelOf(p.key),
        ...(SHOW_ENUM.includes(p.show as SpecShow) ? { show: p.show as SpecShow } : {}),
        ...(p.better === "high" || p.better === "low" ? { better: p.better } : {}),
      },
    ];
  });
}

function useProductsByIds(ids: unknown): {
  items: CommerceProduct[];
  missing: string[];
} {
  const { facts } = useCommerce();
  const list = Array.isArray(ids)
    ? ids.filter((x): x is string => typeof x === "string")
    : [];
  return {
    items: list
      .map((id) => facts.products[id])
      .filter((p): p is CommerceProduct => Boolean(p)),
    missing: list.filter((id) => !facts.products[id]),
  };
}

function compactMetaLine(product: CommerceProduct): string {
  const out: string[] = [];
  if (product.store) out.push(product.store);
  if (product.reviews) out.push(`★ ${product.reviews.rating}`);
  for (const [k, v] of Object.entries(product.attributes)) {
    if (out.length >= 3) break;
    const r = readAttr(v, k);
    if (!r || r.bool !== undefined || r.text.length > 22) continue;
    out.push(r.list ? r.list.slice(0, 3).join(" / ") : r.text);
  }
  return out.join(" · ");
}

/**
 * Build a fresh OpenUI Lang commerce library.
 *
 * Every component accepts ONLY IDs and attribute keys from the LLM; titles, images,
 * live prices, stock, deal history, sizing charts, policies, seats, and slots are
 * hydrated strictly from `CommerceProvider` facts so zero commerce facts can be hallucinated.
 */
export function createToteOpenUILibrary() {
  const Spec = defineComponent({
    name: "Spec",
    props: z.object({
      key: z.string(),
      label: z.string().optional(),
      show: z.enum(SHOW_ENUM).optional(),
      better: z.enum(["high", "low"]).optional(),
    }),
    description:
      'One attribute row by exact key from merchant facts (or "price" / "options"). Values are read live from facts. show: "bar" | "stars" | "swatch" | "chips" | "check" | "text". better: "high" | "low" marks the winner.',
    component: () => null,
  });

  const Lead = defineComponent({
    name: "Lead",
    props: z.object({ text: z.string() }),
    description: "Short editorial headline framing the answer. Never write prices.",
    component: ({ props }) => <h2 className="tu-lead">{props.text}</h2>,
  });

  const Note = defineComponent({
    name: "Note",
    props: z.object({
      text: z.string(),
      tone: z.enum(["info", "good", "warn"]).optional(),
    }),
    description:
      'One sentence of advice or trade-off caveat ("good" for win, "warn" for caveat). Never write prices.',
    component: ({ props }) => (
      <p className={`tu-note tu-note-${props.tone ?? "info"}`}>{props.text}</p>
    ),
  });

  const Suggestions = defineComponent({
    name: "Suggestions",
    props: z.object({ labels: z.array(z.string()) }),
    description: "2 to 4 short follow-up prompts the shopper can tap.",
    component: ({ props }) => {
      const { actions, disabled } = useCommerce();
      return (
        <FollowUpChips
          labels={props.labels ?? []}
          onSelect={actions.onSay}
          disabled={disabled}
        />
      );
    },
  });

  const Pick = defineComponent({
    name: "Pick",
    props: z.object({
      productId: z.string(),
      reason: z.string(),
      highlights: z.array(z.string()).optional(),
    }),
    description:
      "Hero recommendation card hydrated from productId (photo, live price, rating, deal verdict, variant pills, Buy CTA). reason: under 18 words, zero prices. highlights: up to 4 attribute keys.",
    component: ({ props }) => {
      const { facts, actions, disabled, mode, locale } = useCommerce();
      const product = facts.products[props.productId];
      if (!product) return <MissingFact id={props.productId} />;
      return (
        <ProductPick
          product={product}
          reason={props.reason}
          highlights={props.highlights}
          onBuy={actions.onBuy}
          onSay={actions.onSay}
          onWatch={actions.onWatch}
          disabled={disabled}
          mode={mode}
          locale={locale}
        />
      );
    },
  });

  const Options = defineComponent({
    name: "Options",
    props: z.object({
      productIds: z.array(z.string()),
      title: z.string().optional(),
    }),
    description:
      "Compact expandable list of 2 to 6 alternative products. Tapping a row opens its variant pills and Buy CTA.",
    component: ({ props }) => {
      const { items, missing } = useProductsByIds(props.productIds);
      const { actions, disabled, locale } = useCommerce();
      const [openId, setOpenId] = useState<string | null>(null);
      return (
        <section className="tu-card tu-list">
          {props.title && <h3 className="tu-section-label">{props.title}</h3>}
          <ul className="tu-rows">
            {items.map((product) => (
              <li
                key={product.id}
                className={`tu-row-item ${openId === product.id ? "tu-row-open" : ""}`}
              >
                <button
                  type="button"
                  className="tu-row-main"
                  aria-expanded={openId === product.id}
                  onClick={() => setOpenId(openId === product.id ? null : product.id)}
                >
                  <ProductPhoto product={product} size="sm" />
                  <span className="tu-row-text">
                    <span className="tu-row-name">{product.title}</span>
                    <span className="tu-meta">{compactMetaLine(product)}</span>
                  </span>
                  <PriceDisplay product={product} size="sm" locale={locale} showStrike={false} />
                </button>
                {openId === product.id && (
                  <div className="tu-row-buy">
                    <VariantBuyBar
                      product={product}
                      onBuy={actions.onBuy}
                      onSay={actions.onSay}
                      disabled={disabled}
                      locale={locale}
                    />
                  </div>
                )}
              </li>
            ))}
            {missing.map((id) => (
              <li key={id}>
                <MissingFact id={id} />
              </li>
            ))}
          </ul>
        </section>
      );
    },
  });

  const Gallery = defineComponent({
    name: "Gallery",
    props: z.object({
      productIds: z.array(z.string()),
      title: z.string().optional(),
    }),
    description:
      "Visual photo grid for 2 to 8 offerings chosen by eye (apparel, cinema, lifestyle, decor).",
    component: ({ props }) => {
      const { items, missing } = useProductsByIds(props.productIds);
      const { actions, disabled, locale } = useCommerce();
      return (
        <>
          <GalleryGrid
            products={items}
            title={props.title}
            onBuy={actions.onBuy}
            onSay={actions.onSay}
            disabled={disabled}
            locale={locale}
          />
          {missing.map((id) => (
            <MissingFact key={id} id={id} />
          ))}
        </>
      );
    },
  });

  const specRowsSchema = z.array(z.union([Spec.ref, z.string()]));

  const Compare = defineComponent({
    name: "Compare",
    props: z.object({
      productIds: z.array(z.string()),
      rows: specRowsSchema.optional(),
      pickId: z.string().optional(),
      verdict: z.string().optional(),
    }),
    description:
      "Side-by-side visual comparison of 2 to 4 products with photos, ratings, deal verdicts, spec bars/swatches/chips, and Buy CTAs. verdict: one trade-off sentence with zero prices.",
    component: ({ props }) => {
      const { items, missing } = useProductsByIds(props.productIds);
      const { actions, disabled, mode, locale } = useCommerce();
      if (items.length === 0) return <MissingFact id={missing.join(", ")} />;
      return (
        <>
          <VisualCompareMatrix
            products={items}
            rows={parseSpecRows(props.rows)}
            pickId={props.pickId}
            verdict={props.verdict}
            onBuy={actions.onBuy}
            onSay={actions.onSay}
            disabled={disabled}
            mode={mode}
            locale={locale}
          />
          {missing.map((id) => (
            <MissingFact key={id} id={id} />
          ))}
        </>
      );
    },
  });

  const Specs = defineComponent({
    name: "Specs",
    props: z.object({
      productId: z.string(),
      rows: specRowsSchema.optional(),
      title: z.string().optional(),
    }),
    description:
      "Single-product spec sheet with headline KPI figures and structured spec rows.",
    component: ({ props }) => {
      const { facts, actions, disabled, mode, locale } = useCommerce();
      const product = facts.products[props.productId];
      if (!product) return <MissingFact id={props.productId} />;
      return (
        <SpecSheet
          product={product}
          rows={parseSpecRows(props.rows)}
          title={props.title}
          onBuy={actions.onBuy}
          onSay={actions.onSay}
          disabled={disabled}
          mode={mode}
          locale={locale}
        />
      );
    },
  });

  const Table = defineComponent({
    name: "Table",
    props: z.object({
      productIds: z.array(z.string()),
      columns: specRowsSchema.optional(),
      title: z.string().optional(),
    }),
    description:
      "Sortable multi-product catalog table for 3+ items with thumbnails, bars, stars, and live prices.",
    component: ({ props }) => {
      const { items, missing } = useProductsByIds(props.productIds);
      const { actions, disabled, locale } = useCommerce();
      if (items.length === 0) return <MissingFact id={missing.join(", ")} />;
      return (
        <>
          <CatalogTable
            products={items}
            columns={parseSpecRows(props.columns)}
            title={props.title}
            onBuy={actions.onBuy}
            onSay={actions.onSay}
            disabled={disabled}
            locale={locale}
          />
          {missing.map((id) => (
            <MissingFact key={id} id={id} />
          ))}
        </>
      );
    },
  });

  const DealCheck = defineComponent({
    name: "DealCheck",
    props: z.object({ productId: z.string() }),
    description:
      "90-day price range meter, DealScore gauge, drop %, and honest verdict badge (Lowest price / Fair price / Fake sale) read from product facts.",
    component: ({ props }) => {
      const { facts, locale } = useCommerce();
      const product = facts.products[props.productId];
      if (!product) return <MissingFact id={props.productId} />;
      if (!product.deal) return null;
      return (
        <DealGauge
          deal={product.deal}
          currentPrice={product.priceFrom}
          showRangeCard
          locale={locale}
        />
      );
    },
  });

  const SizeGuide = defineComponent({
    name: "SizeGuide",
    props: z.object({ chartId: z.string() }),
    description:
      "Interactive size chart & measurement advisor hydrated from facts.sizes[chartId].",
    component: ({ props }) => {
      const { facts, actions, disabled } = useCommerce();
      const chart = facts.sizes?.[props.chartId];
      if (!chart) return <MissingFact id={props.chartId} />;
      return <SizeAdvisor chart={chart} onAsk={actions.onSay} disabled={disabled} />;
    },
  });

  const Policy = defineComponent({
    name: "Policy",
    props: z.object({ policyId: z.string() }),
    description:
      "Grounded store return/shipping/warranty policy card with source citations hydrated from facts.policies[policyId].",
    component: ({ props }) => {
      const { facts } = useCommerce();
      const policy = facts.policies?.[props.policyId];
      if (!policy) return <MissingFact id={props.policyId} />;
      return <PolicyCitation policy={policy} />;
    },
  });

  const SeatMapBlock = defineComponent({
    name: "SeatMap",
    props: z.object({
      productId: z.string(),
      title: z.string().optional(),
    }),
    description:
      "Interactive live seat map for ticketed events hydrated from facts.seats[productId]. Never invent seat numbers.",
    component: ({ props }) => {
      const { facts, actions, disabled, locale } = useCommerce();
      const map = facts.seats?.[props.productId];
      if (!map) {
        const product = facts.products[props.productId];
        if (!product) return <MissingFact id={props.productId} />;
        return (
          <div className="tu-card tu-pending">
            <p className="tu-reason">Seats for {product.title} aren’t loaded yet.</p>
            <button
              type="button"
              className="tu-btn tu-btn-secondary"
              disabled={disabled}
              onClick={() => actions.onSay?.(`Show me the seats for ${product.title}`)}
            >
              Load seats
            </button>
          </div>
        );
      }
      return (
        <SeatMap
          map={map}
          holds={Object.values(facts.holds ?? {})}
          title={props.title}
          onHold={actions.onHoldSeats}
          disabled={disabled}
          locale={locale}
        />
      );
    },
  });

  const SlotsBlock = defineComponent({
    name: "Slots",
    props: z.object({
      productId: z.string(),
      party: z.number().optional(),
      date: z.string().optional(),
      title: z.string().optional(),
    }),
    description:
      "Interactive bookable days & time slots for restaurants, salons, or rooms hydrated from facts.slots[productId]. Never write times yourself.",
    component: ({ props }) => {
      const { facts, actions, disabled, locale } = useCommerce();
      const slotList = facts.slots?.[props.productId];
      if (!slotList) {
        const product = facts.products[props.productId];
        if (!product) return <MissingFact id={props.productId} />;
        return (
          <div className="tu-card tu-pending">
            <p className="tu-reason">Times for {product.title} aren’t loaded yet.</p>
            <button
              type="button"
              className="tu-btn tu-btn-secondary"
              disabled={disabled}
              onClick={() =>
                actions.onSay?.(`What times are available for ${product.title}?`)
              }
            >
              Load times
            </button>
          </div>
        );
      }
      return (
        <TimeSlots
          slots={slotList}
          title={props.title}
          initialParty={props.party}
          initialDate={props.date}
          onBook={actions.onBookSlot}
          disabled={disabled}
          locale={locale}
        />
      );
    },
  });

  const blockUnion = z.union([
    Lead.ref,
    Note.ref,
    Pick.ref,
    Options.ref,
    Gallery.ref,
    Compare.ref,
    Specs.ref,
    Table.ref,
    DealCheck.ref,
    SizeGuide.ref,
    Policy.ref,
    SeatMapBlock.ref,
    SlotsBlock.ref,
    Suggestions.ref,
  ]);

  const Row = defineComponent({
    name: "Row",
    props: z.object({ children: z.array(blockUnion) }),
    description:
      "Places 2 or 3 blocks side by side on wide screens (stacks on mobile), e.g., Pick beside Specs or DealCheck.",
    component: ({ props, renderNode }) => (
      <div
        className="tu-row-layout"
        style={{
          ["--tu-cols" as string]: Math.min(Math.max((props.children ?? []).length, 1), 3),
        }}
      >
        {(props.children ?? []).map((child, i) => (
          <div key={i} className="tu-col">
            {renderNode(child)}
          </div>
        ))}
      </div>
    ),
  });

  const Section = defineComponent({
    name: "Section",
    props: z.object({
      title: z.string(),
      children: z.array(z.union([blockUnion, Row.ref])),
    }),
    description: "Titled vertical group of blocks to organize a multi-part shopping answer.",
    component: ({ props, renderNode }) => (
      <section className="tu-section">
        <h3 className="tu-section-title">{props.title}</h3>
        <div className="tu-stack">{renderNode(props.children)}</div>
      </section>
    ),
  });

  const Answer = defineComponent({
    name: "Answer",
    props: z.object({
      children: z.array(z.union([blockUnion, Row.ref, Section.ref])),
    }),
    description: "Root container of every commerce generative UI reply.",
    component: ({ props, renderNode }) => (
      <div className="tu-answer">{renderNode(props.children)}</div>
    ),
  });

  return createLibrary({
    root: "Answer",
    components: [
      Answer,
      Row,
      Section,
      Lead,
      Note,
      Suggestions,
      Pick,
      Options,
      Gallery,
      Compare,
      Specs,
      Table,
      Spec,
      DealCheck,
      SizeGuide,
      Policy,
      SeatMapBlock,
      SlotsBlock,
    ],
    componentGroups: [
      {
        name: "Layout & Copy",
        components: ["Answer", "Row", "Section", "Lead", "Note", "Suggestions"],
      },
      {
        name: "Fact-Grounded Products (IDs only; zero prices written by LLM)",
        components: ["Pick", "Options", "Gallery", "Compare", "Specs", "Table", "Spec", "DealCheck"],
      },
      {
        name: "Store Advice & Policies",
        components: ["SizeGuide", "Policy"],
      },
      {
        name: "Live Booking & Seats",
        components: ["SeatMap", "Slots"],
      },
    ],
  });
}

export type ToteOpenUILibrary = ReturnType<typeof createToteOpenUILibrary>;

/** Default singleton OpenUI Lang commerce library. */
export const toteOpenUILibrary: ToteOpenUILibrary = createToteOpenUILibrary();

const DEFAULT_EXAMPLES = [
  `Customer compares two smartphones and cares about battery life:

Aero 5 lasts significantly longer; Lumen X wins on camera sharpness.

\`\`\`openui-lang
root = Answer([lead, cmp, next])
lead = Lead("Aero 5 vs Lumen X for all-day battery")
cmp = Compare(["aero-5", "lumen-x"], [Spec("battery", "Battery", "bar", "high"), Spec("weight", "Weight", "bar", "low"), Spec("main_camera", "Camera", "bar", "high"), Spec("rating", "Rating", "stars", "high")], "aero-5", "Aero 5 leads on battery life; Lumen X is lighter with a sharper camera.")
next = Suggestions(["Show Aero 5 full specs", "Check price history"])
\`\`\``,
  `Customer asks for a summer linen shirt and wants to check sizing:

Here is the top linen match plus complementary pieces and the size chart.

\`\`\`openui-lang
root = Answer([lead, pick, size, more, next])
lead = Lead("Breathable linen for summer heat")
pick = Pick("linen-overshirt", "Airy European linen cut with room through the shoulders", ["fabric", "fit"])
size = SizeGuide("gqsize-shirts")
more = Gallery(["linen-trouser", "linen-blazer"], "Pairs well with")
next = Suggestions(["Compare fabrics", "What is the return policy?"])
\`\`\``,
  `Customer checks if a deal is real:

\`\`\`openui-lang
root = Answer([lead, row])
lead = Lead("90-day price check")
row = Row([pick, deal])
pick = Pick("alpine-shell", "Verified lowest price across tracked retailers", ["waterproof", "weight"])
deal = DealCheck("alpine-shell")
\`\`\``,
];

/** Generate the system prompt teaching an LLM how to compose compact fact-grounded OpenUI Lang. */
export function generateOpenUIPrompt(
  library: ToteOpenUILibrary = toteOpenUILibrary,
  options?: {
    preamble?: string;
    additionalRules?: string[];
    examples?: string[];
  },
): string {
  return library.prompt({
    inlineMode: true,
    preamble:
      options?.preamble ??
      "You compose fact-grounded commerce UI using OpenUI Lang. Write 1–2 concise sentences, then output an openui-lang block referencing ONLY verified IDs and attribute keys returned by tools.",
    additionalRules: options?.additionalRules ?? [
      "Reference productIds, chartIds, policyIds, and attribute keys exactly as returned by merchant tools. Unknown IDs render as missing.",
      "NEVER write a price, currency amount, discount %, stock count, seat number, or time slot in OpenUI Lang. Components hydrate live facts automatically.",
      "Choose layout by category: multi-spec comparison -> Compare with Spec(..., 'bar', 'high'|'low'); editorial browsing -> Gallery; single winner -> Pick; 4+ sortable items -> Table; price history -> DealCheck; sizing -> SizeGuide; store rules -> Policy; tickets -> SeatMap; dining/appointments -> Slots.",
      "Never render checkout forms in OpenUI Lang; call the checkout tool so deterministic checkout handoff cards run.",
    ],
    examples: options?.examples ?? DEFAULT_EXAMPLES,
  });
}

/** Export the JSON Schema specification (`openui.spec.json`) for the Tote OpenUI Lang library. */
export function generateOpenUISpec(library: ToteOpenUILibrary = toteOpenUILibrary) {
  return {
    $schema: "https://openui.com/schema/library-spec.json",
    name: "@machinecommerce/tote-ui",
    version: "0.1.0",
    root: "Answer",
    schema: library.toJSONSchema(),
  };
}
