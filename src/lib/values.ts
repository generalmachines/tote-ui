import type { AttrValue, CommerceProduct, SpecRowConfig } from "../types/commerce.js";
import { money } from "./format.js";

/**
 * Reading and visualizing merchant attribute values.
 * Merchants write "5000 mAh", "6.7 in", 4.6, true, or ["Black", "Sage"];
 * components preserve the exact merchant wording while drawing bars, stars,
 * swatches, chips, or checkmarks automatically.
 */

export interface Reading {
  text: string;
  number?: number;
  unit?: string;
  list?: string[];
  bool?: boolean;
}

export type SpecShow = "text" | "bar" | "stars" | "chips" | "swatch" | "check";

export interface ResolvedSpecRow {
  row: Required<Pick<SpecRowConfig, "key" | "label">> & Pick<SpecRowConfig, "show" | "better">;
  readings: Array<Reading | null>;
  show: SpecShow;
  max: number;
  best: number;
}

const UNIT_SUFFIX: Record<string, string> = {
  g: "g",
  kg: "kg",
  mm: "mm",
  cm: "cm",
  mah: "mAh",
  hz: "Hz",
  gb: "GB",
  mb: "MB",
  w: "W",
  in: "in",
  ml: "ml",
  l: "L",
  min: "min",
  hrs: "h",
  hours: "h",
  days: "days",
  mp: "MP",
  km: "km",
};

export function normalizeKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

/** "main_camera" -> "Main camera"; trailing unit ("weight_g") moves onto numeric value. */
export function labelOf(key: string): string {
  const parts = key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[_\-\s]+/)
    .filter(Boolean);
  if (parts.length > 1 && UNIT_SUFFIX[parts.at(-1)!.toLowerCase()]) parts.pop();
  const s = parts.join(" ").toLowerCase();
  return s ? s[0]!.toUpperCase() + s.slice(1) : key;
}

function keyUnit(key: string): string | undefined {
  const last = key.split(/[_\-\s]+/).at(-1)?.toLowerCase();
  return last && key.includes("_") ? UNIT_SUFFIX[last] : undefined;
}

const fmtNum = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);

export function readAttr(value: AttrValue, key = ""): Reading | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean") return { text: value ? "Yes" : "No", bool: value };
  if (typeof value === "number") {
    const unit = keyUnit(key);
    return { text: unit ? `${fmtNum(value)} ${unit}` : fmtNum(value), number: value, ...(unit ? { unit } : {}) };
  }
  if (Array.isArray(value)) {
    const list = value.map((v) => String(v).trim()).filter(Boolean);
    return list.length ? { text: list.join(", "), list } : null;
  }
  const text = String(value).trim();
  if (!text) return null;
  if (/^(yes|true|y)$/i.test(text)) return { text: "Yes", bool: true };
  if (/^(no|false|n)$/i.test(text)) return { text: "No", bool: false };

  const numMatch = /^(-?\d[\d,]*(?:\.\d+)?)\s*([^\d\s,;/][^,;/]{0,11})?$/.exec(text);
  if (numMatch) {
    const number = Number(numMatch[1]!.replace(/,/g, ""));
    if (Number.isFinite(number)) {
      return { text, number, ...(numMatch[2] ? { unit: numMatch[2].trim() } : {}) };
    }
  }
  const parts = text.split(/\s*[,|;]\s*/).filter(Boolean);
  if (parts.length >= 2 && parts.every((p) => p.length <= 24)) {
    return { text: parts.join(", "), list: parts };
  }
  return { text };
}

const COLOR_MAP: Record<string, string> = {
  black: "#16181d",
  white: "#ffffff",
  ivory: "#f6f1e4",
  cream: "#f3ead7",
  beige: "#dfd0b4",
  sand: "#d6c4a1",
  tan: "#c19a6b",
  camel: "#b88a55",
  brown: "#6f4e37",
  chocolate: "#4a3024",
  grey: "#8b929c",
  gray: "#8b929c",
  charcoal: "#3a3f47",
  graphite: "#444a52",
  silver: "#c9ced6",
  slate: "#5d6b7a",
  navy: "#1c2e55",
  blue: "#2f6fde",
  sky: "#7ec3f7",
  teal: "#12827a",
  green: "#2f8f4e",
  sage: "#9bb09a",
  olive: "#6f7a3b",
  forest: "#23513a",
  mint: "#a9e3c9",
  yellow: "#f2c53d",
  mustard: "#c99a2e",
  gold: "#c9a24a",
  orange: "#ee8434",
  coral: "#f27b6a",
  red: "#cf3030",
  burgundy: "#6e1f2e",
  maroon: "#6a1f24",
  wine: "#5c1a2b",
  pink: "#f3a6c0",
  rose: "#d98a94",
  blush: "#f1cfc9",
  purple: "#7a4fc4",
  lavender: "#c3b3e6",
  lilac: "#cdb6e3",
  indigo: "#3b3f9c",
  khaki: "#b3a57a",
  stone: "#b9b3a6",
  midnight: "#141a2e",
  titanium: "#8d8a84",
  copper: "#b56b45",
  bronze: "#8c6a3f",
  denim: "#3f5f8f",
  natural: "#e7dcc5",
};

/** Resolve a merchant color label ("Midnight Black", "Sage", "#1F5F4A") to a CSS hex value. */
export function colorOf(name: string): string | null {
  const s = name.trim().toLowerCase();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(s)) return s;
  const words = s.split(/[\s/-]+/);
  for (const w of [...words].reverse()) {
    if (COLOR_MAP[w]) return COLOR_MAP[w]!;
  }
  return null;
}

/** Infer the best visualization style from attribute key and values. */
export function autoShow(key: string, readings: Array<Reading | null>): SpecShow {
  const have = readings.filter((r): r is Reading => Boolean(r));
  if (have.length === 0) return "text";
  if (/rating|stars|score|review/i.test(key) && have.every((r) => r.number !== undefined && r.number <= 5)) {
    return "stars";
  }
  if (have.every((r) => r.bool !== undefined)) return "check";
  const lists = have.flatMap((r) =>
    r.list ?? (r.number === undefined && r.bool === undefined ? [r.text] : []),
  );
  if (/colou?r|shade|finish/i.test(key) && lists.length > 0 && lists.some((c) => colorOf(c))) {
    return "swatch";
  }
  if (have.some((r) => r.list)) return "chips";
  const numbers = have.map((r) => r.number).filter((n): n is number => n !== undefined);
  if (numbers.length === have.length && new Set(numbers).size > 1 && numbers.every((n) => n >= 0)) {
    return "bar";
  }
  return "text";
}

/** Index of the single winning value in a row, or -1 if tied/incomparable. */
export function bestIndex(
  readings: Array<Reading | null>,
  better: "high" | "low" | undefined,
): number {
  if (!better) return -1;
  const nums = readings.map((r) => r?.number);
  const present = nums.filter((n): n is number => n !== undefined);
  if (present.length < 2) return -1;
  const target = better === "high" ? Math.max(...present) : Math.min(...present);
  return nums.filter((n) => n === target).length === 1 ? nums.indexOf(target) : -1;
}

/** Read a grounded value for a key from a CommerceProduct (supports "price", "options", "rating", or any attribute). */
export function productValueOf(product: CommerceProduct, key: string): Reading | null {
  const k = normalizeKey(key);
  if (k === "price") {
    const to = product.priceTo ?? product.priceFrom;
    return {
      text:
        product.priceFrom.amount === to.amount
          ? money(product.priceFrom)
          : `From ${money(product.priceFrom)}`,
      number: product.priceFrom.amount,
    };
  }
  if (k === "options" || k === "sizes" || k === "variants") {
    const list = product.variants
      .filter((v) => v.available)
      .map((v) => v.title.replace(`${product.title} · `, "").trim());
    return list.length > 0 ? { text: list.join(", "), list } : null;
  }
  const hit =
    Object.keys(product.attributes).find((a) => normalizeKey(a) === k) ??
    Object.keys(product.attributes).find((a) => normalizeKey(labelOf(a)) === k);
  if (hit) return readAttr(product.attributes[hit], hit);
  if ((k === "rating" || k === "reviews" || k === "stars") && product.reviews) {
    return { text: String(product.reviews.rating), number: product.reviews.rating };
  }
  return null;
}

/** Automatically select up to 8 most-populated attributes across a set of products. */
export function autoSpecRows(products: CommerceProduct[], maxRows = 8): SpecRowConfig[] {
  const keys = [...new Set(products.flatMap((p) => Object.keys(p.attributes)))];
  return keys
    .map((key) => ({ key, have: products.filter((p) => readAttr(p.attributes[key], key)).length }))
    .filter((k) => k.have > 0)
    .sort((a, b) => b.have - a.have)
    .slice(0, maxRows)
    .map(({ key }) => ({
      key,
      label: labelOf(key),
      ...(/rating|stars|score/i.test(key) ? { better: "high" as const } : {}),
    }));
}

/** Resolve spec row definitions against a list of products. */
export function resolveSpecRows(
  products: CommerceProduct[],
  rows?: Array<SpecRowConfig | string>,
): ResolvedSpecRow[] {
  const configs: SpecRowConfig[] =
    rows && rows.length > 0
      ? rows.map((r) => (typeof r === "string" ? { key: r, label: labelOf(r) } : r))
      : autoSpecRows(products);

  return configs
    .map((cfg) => {
      const row = {
        key: cfg.key,
        label: cfg.label || labelOf(cfg.key),
        ...(cfg.show ? { show: cfg.show } : {}),
        ...(cfg.better ? { better: cfg.better } : {}),
      };
      const readings = products.map((p) => productValueOf(p, row.key));
      const show =
        row.show ?? (normalizeKey(row.key) === "price" ? "text" : autoShow(row.key, readings));
      const numbers = readings.map((r) => r?.number).filter((n): n is number => n !== undefined);
      return {
        row,
        readings,
        show,
        max: numbers.length ? Math.max(...numbers) : 0,
        best: bestIndex(readings, row.better),
      };
    })
    .filter((r) => r.readings.some(Boolean));
}
