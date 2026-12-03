import type { CommerceProduct, Money } from "../types/commerce.js";

const minorDigitsCache = new Map<string, number>();

/** Number of minor-unit digits for an ISO-4217 currency (USD -> 2, JPY -> 0, THB -> 2). */
export function minorDigits(currency: string): number {
  const code = currency.toUpperCase();
  const cached = minorDigitsCache.get(code);
  if (cached !== undefined) return cached;
  let digits = 2;
  try {
    digits =
      new Intl.NumberFormat("en-US", { style: "currency", currency: code }).resolvedOptions()
        .maximumFractionDigits ?? 2;
  } catch {
    digits = 2;
  }
  minorDigitsCache.set(code, digits);
  return digits;
}

/** Format a minor-unit Money object using the currency's native minor digits. */
export function money(m: Money, locale = "en-US"): string {
  const digits = minorDigits(m.currency);
  const unit = 10 ** digits;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: m.currency.toUpperCase(),
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: m.amount % unit === 0 ? 0 : digits,
      maximumFractionDigits: digits,
    }).format(m.amount / unit);
  } catch {
    return `${(m.amount / unit).toFixed(digits)} ${m.currency}`;
  }
}

/** Format a product's price or price range ("$129", "$12–$18", or "Free"). */
export function priceRangeText(product: CommerceProduct, locale = "en-US"): string {
  const to = product.priceTo ?? product.priceFrom;
  if (to.amount === 0 && product.priceFrom.amount === 0) return "Free";
  return product.priceFrom.amount === to.amount
    ? money(product.priceFrom, locale)
    : `${money(product.priceFrom, locale)}–${money(to, locale)}`;
}

/** Split prefix ("From") and formatted starting price when variants differ. */
export function fromPrice(
  product: CommerceProduct,
  locale = "en-US",
): { prefix: string; price: string } {
  const to = product.priceTo ?? product.priceFrom;
  if (to.amount === 0 && product.priceFrom.amount === 0) return { prefix: "", price: "Free" };
  return {
    prefix: product.priceFrom.amount === to.amount ? "" : "From",
    price: money(product.priceFrom, locale),
  };
}

/** Compact count for review counts (1240 -> "1.2k"). */
export function compactCount(n: number): string {
  if (n >= 10_000) return `${Math.round(n / 1000)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

/** Format 24-hour "19:30" into "7:30 pm". */
export function clockTime(time: string): string {
  const parts = time.split(":").map(Number);
  const h = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** Format YYYY-MM-DD into { week: "Sat", day: "5 Dec" }. */
export function dayLabel(date: string): { week: string; day: string } {
  const d = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return { week: "", day: date };
  return {
    week: d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
    day: d.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" }),
  };
}

/**
 * Detect currency/price literals written directly in text or an OpenUI Lang program.
 * Used by `validateOpenUIProgram` to verify the LLM did not hallucinate prices.
 */
export function findMoneyMentions(
  text: string,
  defaultCurrency = "USD",
): Array<{ raw: string; money: Money }> {
  const symbolMap: Record<string, string> = {
    $: defaultCurrency,
    "€": "EUR",
    "£": "GBP",
    "¥": "JPY",
    "฿": "THB",
  };
  const pattern =
    /(?:(?<sym>[$€£¥฿])\s*(?<num1>\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)|(?<num2>\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\s*(?<code>USD|EUR|GBP|THB|JPY|CAD|AUD)\b)/gi;
  const out: Array<{ raw: string; money: Money }> = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const sym = match.groups?.sym;
    const code = match.groups?.code;
    const rawNum = match.groups?.num1 ?? match.groups?.num2;
    if (!rawNum) continue;
    const currency = (code ? code.toUpperCase() : symbolMap[sym ?? "$"]) ?? defaultCurrency;
    const val = Number(rawNum.replace(/,/g, ""));
    if (!Number.isFinite(val)) continue;
    const unit = 10 ** minorDigits(currency);
    out.push({ raw: match[0], money: { amount: Math.round(val * unit), currency } });
  }
  return out;
}
