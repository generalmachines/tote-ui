# tote-ui

Open-source commerce UI components for AI chat, by Machine Commerce.
**Live playground:** [tote.machinecommerce.co/ui](https://tote.machinecommerce.co/ui) · **License:** [MIT](./LICENSE) · **Package name:** `@machinecommerce/tote-ui`

## What it is

tote-ui is a set of React components for showing shopping answers inside an AI chat: product picks, side-by-side comparisons, catalog tables, deal checks, spec sheets, size advice, seat and time-slot pickers, store policies and checkout handoff.

The model decides which components to show and which product IDs to reference. Prices, stock, variants, ratings and links come from your tool results (the `facts` you pass in), not from the model. If the model references a product ID that isn't in `facts`, the OpenUI renderer shows a "missing" placeholder instead of an invented value.

Colors, fonts, corner radius and density are set with CSS variables, so the components can match your brand. You can drive them with [OpenUI Lang](https://openui.com), install them as shadcn registry items, or use them as plain React components.

[![tote-ui playground at tote.machinecommerce.co/ui](docs/screenshot.png)](https://tote.machinecommerce.co/ui)

---

## Why keep facts out of the model's output?

In commerce, an LLM should have complete creative freedom over **composition**—deciding whether to show a hero `Pick`, a visual `Compare` matrix with battery bars, an editorial `Gallery`, a `DealCheck` 90-day range meter, a `SizeGuide`, or a live `SeatMap`.

But an LLM should **never** be allowed to write a price, discount percentage, stock count, seat number, or return policy from memory.

With `@machinecommerce/tote-ui` + [OpenUI Lang](https://openui.com):
1. Your agent calls merchant/commerce tools and passes the verified results as `facts`.
2. The LLM emits compact **OpenUI Lang** referencing only verified IDs and attribute keys:
   ```openui-lang
   root = Answer([lead, cmp, next])
   lead = Lead("Aero 5 vs Lumen X for all-day battery")
   cmp = Compare(["aero-5", "lumen-x"], [
     Spec("battery", "Battery", "bar", "high"),
     Spec("weight", "Weight", "bar", "low"),
     Spec("colors", "Colors", "swatch")
   ], "aero-5", "Aero 5 lasts longer; Lumen X is lighter.")
   next = Suggestions(["Show Aero 5 full specs", "Check 90-day price history"])
   ```
3. `<ToteOpenUIRenderer />` hydrates every price, variant pill, photo, rating, deal gauge, and CTA straight from `facts`. An unknown ID renders a missing-fact fallback instead of an invented value, and `validateOpenUIProgram()` flags price literals and unknown IDs in the model's output so you can block them before they reach the user.

---

## Quick Start

`@machinecommerce/tote-ui` is not published to npm yet. Install the components you need from the shadcn registry, or build the package from source.

### Install components with the shadcn CLI

Each component is a self-contained shadcn registry item. The files are copied into `components/tote-ui/` in your project, so you own the code.

```bash
# Individual components
npx shadcn@latest add https://tote.machinecommerce.co/r/product-pick.json
npx shadcn@latest add https://tote.machinecommerce.co/r/compare-matrix.json
npx shadcn@latest add https://tote.machinecommerce.co/r/deal-gauge.json
npx shadcn@latest add https://tote.machinecommerce.co/r/size-advisor.json
npx shadcn@latest add https://tote.machinecommerce.co/r/checkout-handoff.json

# The full OpenUI Lang commerce set
npx shadcn@latest add https://tote.machinecommerce.co/r/openui-commerce.json
```

After a shadcn install, import from your local path (for example `@/components/tote-ui`) instead of `@machinecommerce/tote-ui` in the examples below.

### Build from source

```bash
git clone https://github.com/generalmachines/tote-ui.git
cd tote-ui
pnpm install
pnpm run build   # writes dist/, openui.spec.json, registry.json and public/r/*.json
```

Then add it to your app with a local path, for example `pnpm add ../tote-ui`, and import the stylesheet once:

```tsx
import "@machinecommerce/tote-ui/styles.css";
```

---

## OpenUI Lang Integration

```tsx
import {
  ToteOpenUIRenderer,
  generateOpenUIPrompt,
  validateOpenUIProgram,
  type CommerceFacts,
} from "@machinecommerce/tote-ui/openui";
import "@machinecommerce/tote-ui/styles.css";

// 1. Feed the generated OpenUI Lang system prompt to your LLM
const systemPrompt = generateOpenUIPrompt();

// 2. Render any OpenUI Lang program (or mixed prose + fenced ```openui-lang``` reply)
export function ShoppingAnswer({
  program,
  facts,
}: {
  program: string;
  facts: CommerceFacts;
}) {
  const check = validateOpenUIProgram(program, facts);
  if (check.hallucinatedPrices.length > 0) {
    console.warn("Blocked hallucinated prices:", check.hallucinatedPrices);
  }

  return (
    <ToteOpenUIRenderer
      program={program}
      facts={facts}
      theme="northfield"
      mode="consumer" // switch to "dev" to inspect grounded JSON facts & OpenUI source
      actions={{
        onBuy: ({ productId, variantId, quantity }) => startCheckout({ productId, variantId, quantity }),
        onSay: (prompt) => sendUserMessage(prompt),
        onHoldSeats: ({ productId, seatIds }) => holdSeats(productId, seatIds),
        onBookSlot: (booking) => createReservation(booking),
      }}
    />
  );
}
```

A machine-readable OpenUI library schema is also exported via `generateOpenUISpec()` and shipped in [`openui.spec.json`](./openui.spec.json).

---

## Brand theming

One theme object sets the look. `--tote-accent-ink` is picked automatically: white if it reaches 4.5:1 contrast on the accent, otherwise whichever of `#ffffff` or `#0a1b33` has more contrast.

### 6 Built-In Presets

| Preset Key | Brand | Accent | Mode | Density | Radius |
| --- | --- | --- | --- | --- | --- |
| `tote` | Tote Default | `#1A66D6` | Light | Comfortable | `18px` |
| `gqsize` | GQSize Bangkok | `#0F2744` | Light | Comfortable | `12px` |
| `northfield` | Northfield Outdoor | `#1F5F4A` | Light | Comfortable | `14px` |
| `monsoon` | Monsoon Roasters | `#8A2C1D` | Light | Comfortable | `10px` |
| `volt` | Volt Mobile | `#2563EB` on `#0F1117` | Dark | Compact | `14px` |
| `machine-commerce` | Archival Paper | `#d23a2c` on `#f4f1e6` | Light | Compact | `4px` |

### Custom Brand Theme & Copy-Pasteable CSS

```tsx
import { brandStyleProps, generateBrandCss } from "@machinecommerce/tote-ui/theme";

const customTheme = {
  name: "Kyoto Linen",
  accent: "#2D4F43",
  surface: "#F7F5EF",
  card: "#FFFFFF",
  ink: "#161816",
  muted: "#5A625E",
  radius: 10,
  headingFont: '"Newsreader", Georgia, serif',
  bodyFont: '"Inter", system-ui, sans-serif',
  density: "comfortable" as const,
  mode: "light" as const,
};

// Apply inline to any container
<div {...brandStyleProps(customTheme)}>{children}</div>;

// Or export copy-pasteable CSS variables
console.log(generateBrandCss(customTheme));
```

---

## Component Catalog

| Component | OpenUI Block | Shadcn Registry Item | Purpose |
| --- | --- | --- | --- |
| `ProductPick` | `Pick` | `product-pick.json` | Hero match with photo, fabric/subtitle, live price, rating + review snippet, deal badge, variant pills, Buy CTA, Dev facts drawer |
| `VisualCompareMatrix` | `Compare` | `compare-matrix.json` | Side-by-side multi-product matrix with photos, prices, ratings, deal verdicts, visual spec bars/swatches/chips/checks, winner column, variant pills, Buy CTAs |
| `DealGauge` | `DealCheck` | `deal-gauge.json` | 0–100 DealScore SVG semicircle gauge + 90-day price range meter, drop % pill, honest verdict (`Lowest price` / `Fair price` / `Fake sale`), sourced reason |
| `SpecSheet` | `Specs` | `spec-sheet.json` | Headline numeric KPI stat tiles + structured attribute rows + Buy CTA |
| `CatalogTable` | `Table` | `catalog-table.json` | Sortable multi-product table with thumbnails, live prices, stars, and bar columns |
| `GalleryGrid` | `Gallery` | `gallery-grid.json` | Editorial photo grid with expandable inline detail drawer & variant picker |
| `SizeAdvisor` | `SizeGuide` | `size-advisor.json` | Interactive measurement table, highlighted recommended size, quick measurement chips, source citation |
| `PolicyCitation` | `Policy` | `policy-citation.json` | Return/shipping/warranty facts, condition pills, verbatim multilingual store quotes, unknown disclosures, verified source links |
| `SeatMap` & `SeatHoldCard` | `SeatMap` | `seat-map.json` | Interactive cinema/venue seat picker with tier pricing, max-per-order enforcement, and live `mm:ss` hold countdown |
| `TimeSlots` & `BookingReceipt` | `Slots` | `time-slots.json` | Restaurant/service reservation picker (party stepper, days, times, deposit callout, consent form) + confirmed receipt |
| `CheckoutConfirm`, `CheckoutHandoff`, `OrderReceipt` | *(deterministic)* | `checkout-handoff.json` | Human-in-the-loop confirm gate, Shopify cart permalink / UCP checkout handoff with price-change alert & Consumer/Dev payload toggle, and paid receipt |
| `FollowUpChips` | `Suggestions` | `openui-commerce.json` | Interactive suggested follow-up prompt pills |

---

## Subpath Exports

- `@machinecommerce/tote-ui` — All components, theme helpers, types, utilities, and OpenUI Lang adapter
- `@machinecommerce/tote-ui/openui` — `createToteOpenUILibrary`, `toteOpenUILibrary`, `ToteOpenUIRenderer`, `generateOpenUIPrompt`, `generateOpenUISpec`, `validateOpenUIProgram`, `splitOpenUIReply`
- `@machinecommerce/tote-ui/theme` — `BrandTheme`, `BRAND_PRESETS`, `brandStyleProps`, `generateBrandCss`, `contrastRatio`, `bestForegroundOn`
- `@machinecommerce/tote-ui/styles.css` — Standalone CSS with `--tote-*` tokens

---

## Development

```bash
pnpm install
pnpm run typecheck
pnpm run build      # compiles dist/, openui.spec.json, registry.json, and public/r/*.json
pnpm test           # runs full Vitest + React Testing Library suite
```

## License

MIT © 2026 General Machines / Machine Commerce
