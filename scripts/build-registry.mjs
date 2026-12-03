import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const SRC = join(ROOT, "src");
const PUBLIC_R = join(ROOT, "public", "r");

mkdirSync(PUBLIC_R, { recursive: true });

/** Strip `.js` extensions on relative imports so dropped shadcn files work in Next.js/Vite/TS. */
function rewriteForShadcn(source) {
  return source.replace(/(from\s+["'])(\.\.?\/[^"']+)\.js(["'])/g, "$1$2$3");
}

function readSource(relPath) {
  const full = join(SRC, relPath);
  const raw = readFileSync(full, "utf8");
  return relPath.endsWith(".css") ? raw : rewriteForShadcn(raw);
}

function fileEntry(srcRelPath, type = "registry:component") {
  const target = `components/tote-ui/${srcRelPath}`;
  return {
    path: target,
    type,
    target,
    content: readSource(srcRelPath),
  };
}

const BASE_TYPES = ["types/commerce.ts", "registry:lib"];
const BASE_FORMAT = ["lib/format.ts", "registry:lib"];
const BASE_VALUES = ["lib/values.ts", "registry:lib"];
const BASE_THEME = ["theme/brand.ts", "registry:lib"];
const BASE_CSS = ["styles/tote-ui.css", "registry:style"];
const BASE_PRIMITIVES = ["components/primitives.tsx", "registry:component"];
const BASE_CONTEXT = ["context/commerce-context.tsx", "registry:lib"];

const ITEMS = [
  {
    name: "product-pick",
    type: "registry:component",
    title: "Product Pick",
    description:
      "Fact-grounded hero product recommendation card with photo, live price, star rating & review snippet, deal badge, selectable variant/size pills, Buy/Checkout CTA, and optional Dev facts inspector.",
    dependencies: [],
    files: [
      ["components/product-pick.tsx", "registry:component"],
      ["components/deal-gauge.tsx", "registry:component"],
      BASE_PRIMITIVES,
      BASE_TYPES,
      BASE_FORMAT,
      BASE_VALUES,
      BASE_CSS,
    ],
  },
  {
    name: "compare-matrix",
    type: "registry:component",
    title: "Visual Compare Matrix",
    description:
      "Multi-product side-by-side comparison matrix with photos, live prices, star ratings, deal verdicts, visual spec bars/swatches/chips/checks, winner column highlight, variant pills, and Buy CTAs.",
    dependencies: [],
    files: [
      ["components/visual-compare-matrix.tsx", "registry:component"],
      ["components/deal-gauge.tsx", "registry:component"],
      BASE_PRIMITIVES,
      BASE_TYPES,
      BASE_FORMAT,
      BASE_VALUES,
      BASE_CSS,
    ],
  },
  {
    name: "deal-gauge",
    type: "registry:component",
    title: "Deal Gauge",
    description:
      "Unified 0-100 DealScore semicircle SVG gauge and 90-day price range meter with drop % badge, honest verdict badge (Lowest price / Fair price / Fake sale), and sourced reason line.",
    dependencies: [],
    files: [
      ["components/deal-gauge.tsx", "registry:component"],
      BASE_TYPES,
      BASE_FORMAT,
      BASE_CSS,
    ],
  },
  {
    name: "spec-sheet",
    type: "registry:component",
    title: "Spec Sheet",
    description:
      "Single-product technical spec sheet with headline numeric KPI stat tiles, structured spec rows (bars, swatches, chips, checks, stars), and grounded Buy bar.",
    dependencies: [],
    files: [
      ["components/spec-sheet.tsx", "registry:component"],
      BASE_PRIMITIVES,
      BASE_TYPES,
      BASE_FORMAT,
      BASE_VALUES,
      BASE_CSS,
    ],
  },
  {
    name: "catalog-table",
    type: "registry:component",
    title: "Catalog Table",
    description:
      "Sortable multi-product catalog table with thumbnails, live prices, rating stars, bar columns, and Buy/View actions.",
    dependencies: [],
    files: [
      ["components/catalog-table.tsx", "registry:component"],
      BASE_PRIMITIVES,
      BASE_TYPES,
      BASE_FORMAT,
      BASE_VALUES,
      BASE_CSS,
    ],
  },
  {
    name: "gallery-grid",
    type: "registry:component",
    title: "Gallery Grid",
    description:
      "Visual editorial photo grid for apparel, cinema, and lifestyle with inline expandable detail drawer and variant selector.",
    dependencies: [],
    files: [
      ["components/gallery-grid.tsx", "registry:component"],
      BASE_PRIMITIVES,
      BASE_TYPES,
      BASE_FORMAT,
      BASE_VALUES,
      BASE_CSS,
    ],
  },
  {
    name: "size-advisor",
    type: "registry:component",
    title: "Size Advisor",
    description:
      "Interactive measurement table with highlighted recommended size column, quick measurement chips, handoff permalink, and store source citation.",
    dependencies: [],
    files: [
      ["components/size-advisor.tsx", "registry:component"],
      BASE_PRIMITIVES,
      BASE_TYPES,
      BASE_FORMAT,
      BASE_VALUES,
      BASE_CSS,
    ],
  },
  {
    name: "seat-map",
    type: "registry:component",
    title: "Seat Map & Hold Timer",
    description:
      "Interactive venue/cinema seat map with tier color coding, max-per-order enforcement, live total, and SeatHoldCard countdown timer.",
    dependencies: [],
    files: [
      ["components/seat-map.tsx", "registry:component"],
      BASE_TYPES,
      BASE_FORMAT,
      BASE_CSS,
    ],
  },
  {
    name: "time-slots",
    type: "registry:component",
    title: "Time Slots & Booking Receipt",
    description:
      "Interactive restaurant/service reservation picker with party stepper, day tabs, time slot pills, email+consent form, and BookingReceipt card.",
    dependencies: [],
    files: [
      ["components/time-slots.tsx", "registry:component"],
      BASE_TYPES,
      BASE_FORMAT,
      BASE_CSS,
    ],
  },
  {
    name: "checkout-handoff",
    type: "registry:component",
    title: "Checkout Confirm, Handoff & Receipt",
    description:
      "Deterministic checkout cards for Shopify cart permalinks and UCP checkout sessions, with price-change alerts, Consumer vs Dev payload view, and OrderReceipt.",
    dependencies: [],
    files: [
      ["components/checkout.tsx", "registry:component"],
      BASE_TYPES,
      BASE_FORMAT,
      BASE_CSS,
    ],
  },
  {
    name: "policy-citation",
    type: "registry:component",
    title: "Policy Citation",
    description:
      "Store return, shipping, and warranty policy card with condition badges, verbatim store quotes, unknown-fact disclosures, and clickable source citations.",
    dependencies: [],
    files: [
      ["components/policy-citation.tsx", "registry:component"],
      BASE_PRIMITIVES,
      BASE_TYPES,
      BASE_FORMAT,
      BASE_VALUES,
      BASE_CSS,
    ],
  },
  {
    name: "openui-commerce",
    type: "registry:component",
    title: "OpenUI Lang Commerce Suite",
    description:
      "Complete fact-grounded Commerce Generative UI suite for OpenUI Lang (@openuidev/react-lang + @openuidev/lang-core) with brand token presets, all commerce cards, renderer, prompt generator, and anti-hallucination validator.",
    dependencies: ["@openuidev/lang-core", "@openuidev/react-lang", "zod"],
    files: [
      ["openui/library.tsx", "registry:component"],
      ["openui/renderer.tsx", "registry:component"],
      ["openui/program.ts", "registry:lib"],
      ["openui/index.ts", "registry:lib"],
      ["components/product-pick.tsx", "registry:component"],
      ["components/visual-compare-matrix.tsx", "registry:component"],
      ["components/deal-gauge.tsx", "registry:component"],
      ["components/spec-sheet.tsx", "registry:component"],
      ["components/catalog-table.tsx", "registry:component"],
      ["components/gallery-grid.tsx", "registry:component"],
      ["components/size-advisor.tsx", "registry:component"],
      ["components/policy-citation.tsx", "registry:component"],
      ["components/seat-map.tsx", "registry:component"],
      ["components/time-slots.tsx", "registry:component"],
      ["components/checkout.tsx", "registry:component"],
      ["components/follow-up-chips.tsx", "registry:component"],
      BASE_PRIMITIVES,
      BASE_CONTEXT,
      BASE_THEME,
      BASE_TYPES,
      BASE_FORMAT,
      BASE_VALUES,
      BASE_CSS,
    ],
  },
];

const indexItems = [];

for (const item of ITEMS) {
  const files = item.files.map(([rel, type]) => fileEntry(rel, type));
  const itemManifest = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies,
    registryDependencies: [],
    files,
  };
  writeFileSync(
    join(PUBLIC_R, `${item.name}.json`),
    `${JSON.stringify(itemManifest, null, 2)}\n`,
    "utf8",
  );

  indexItems.push({
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies: item.dependencies,
    registryDependencies: [],
    files: item.files.map(([rel, type]) => ({
      path: `src/${rel}`,
      type,
      target: `components/tote-ui/${rel}`,
    })),
  });
}

const registryIndex = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "tote-ui",
  homepage: "https://github.com/generalmachines/tote-ui",
  items: indexItems,
};

writeFileSync(
  join(ROOT, "registry.json"),
  `${JSON.stringify(registryIndex, null, 2)}\n`,
  "utf8",
);
writeFileSync(
  join(PUBLIC_R, "registry.json"),
  `${JSON.stringify(registryIndex, null, 2)}\n`,
  "utf8",
);

// Also generate openui.spec.json from compiled dist/openui/index.js if present
try {
  const openuiModule = await import(pathToFileURL(join(ROOT, "dist", "openui", "index.js")).href);
  if (typeof openuiModule.generateOpenUISpec === "function") {
    const spec = openuiModule.generateOpenUISpec();
    writeFileSync(
      join(ROOT, "openui.spec.json"),
      `${JSON.stringify(spec, null, 2)}\n`,
      "utf8",
    );
  }
} catch (err) {
  console.warn("Skipping openui.spec.json generation (build dist first):", err.message);
}

console.log(`Built shadcn v2 registry (${ITEMS.length} items) in ${PUBLIC_R}`);
