/**
 * Unified fact-grounded commerce types across Tote Tools, Storefront, MCP, and Consumer surfaces.
 *
 * Every factual field (prices, stock, ratings, specs, seats, times, policies) originates from
 * merchant or verified tool data — never from LLM-authored prose.
 */

export type AttrValue = string | number | boolean | string[] | null | undefined;

export interface Money {
  /** Amount in currency minor units (e.g. 12900 = $129.00 for USD; 1500 = ¥1,500 for JPY). */
  amount: number;
  /** ISO-4217 currency code (e.g. "USD", "THB", "EUR", "GBP", "JPY"). */
  currency: string;
}

export interface ProductVariant {
  id: string;
  title: string;
  price: Money;
  available: boolean;
  sku?: string;
  attributes?: Record<string, string>;
}

export type DealVerdict = "lowest" | "good" | "fair" | "fake_was" | "overpriced";

export interface DealInfo {
  /** 0–100 Tote DealScore (0–39 Overpriced, 40–69 Fair, 70–100 Great deal). */
  score?: number | null;
  /** Evidence-backed verdict badge. */
  verdict?: DealVerdict | null;
  /** Short basis line (e.g. "Lowest in 90 days", "Lowest of 4 stores"). */
  verdictNote?: string | null;
  /** 90-day usual/median price in minor units. */
  usualPrice?: Money | null;
  /** Store-claimed "was" / list price in minor units. */
  wasPrice?: Money | null;
  /** 90-day observed low price in minor units. */
  lowest90d?: Money | null;
  /** 90-day observed high price in minor units. */
  highest90d?: Money | null;
  /** Percentage drop vs usual/was price (0–100). */
  dropPct?: number | null;
  /** One-sentence sourced explanation built from observed price history. */
  reason?: string | null;
}

export interface ProductReviewSummary {
  /** Average star rating (0–5). */
  rating: number;
  /** Total verified review count. */
  count?: number;
  /** Short grounded review snippet from verified buyers. */
  snippet?: string;
  /** Optional reviewer label (e.g. "Verified buyer"). */
  author?: string;
}

export interface SourceCitation {
  label: string;
  url?: string | null;
}

export type OfferingAvailability =
  | "in_stock"
  | "low_stock"
  | "out_of_stock"
  | "seats"
  | "slots";

export type TransactionMode = "buy" | "book" | "rent" | "reserve" | "quote" | "lead";

export interface CommerceProduct {
  id: string;
  title: string;
  /** Short subtitle, fabric, or primary highlight (e.g. "100% European linen · Relaxed fit"). */
  subtitle?: string;
  brand?: string;
  store?: string;
  category?: string;
  blurb?: string;
  image?: string | null;
  url?: string | null;
  priceFrom: Money;
  priceTo?: Money;
  variants: ProductVariant[];
  attributes: Record<string, AttrValue>;
  reviews?: ProductReviewSummary;
  deal?: DealInfo;
  availability?: OfferingAvailability;
  transactionMode?: TransactionMode;
  /** Direct checkout permalink (e.g. Shopify cart permalink or UCP checkout URL). */
  checkoutUrl?: string | null;
}

export interface SpecRowConfig {
  key: string;
  label?: string;
  show?: "text" | "bar" | "stars" | "chips" | "swatch" | "check";
  better?: "high" | "low";
}

export interface SizeChartRow {
  label: string;
  values: string[];
}

export interface SizeChartData {
  id: string;
  title: string;
  name: string;
  rows: SizeChartRow[];
  /** Zero-based column index to highlight as the recommended size. */
  highlightIndex?: number | null;
  recommendation?: {
    size: string;
    generic?: string;
    why?: string;
  } | null;
  quickMeasurements?: Array<{ label: string; prompt: string }>;
  fallback?: string | null;
  handoff?: {
    label: string;
    variant: string;
    url: string;
    note?: string;
    preview?: boolean;
  } | null;
  citation?: SourceCitation | null;
  footer?: string | null;
}

export interface PolicyFact {
  key: string;
  label: string;
  text: string;
  condition?: string | null;
  quote?: { lang?: string; text: string } | null;
  gloss?: string | null;
  citation?: SourceCitation | null;
}

export interface PolicyData {
  id: string;
  title: string;
  facts: PolicyFact[];
  unknown?: string[];
  contact?: { email?: string | null; phone?: string | null } | null;
  footer?: string | null;
}

export interface SeatTier {
  id: string;
  label: string;
  price: Money;
  variantId?: string;
}

export interface SeatCell {
  id: string;
  label: string;
  col: number;
  tierId: string;
  status: "available" | "sold" | "held" | "blocked";
}

export interface SeatRow {
  label: string;
  seats: SeatCell[];
}

export interface SeatMapData {
  id: string;
  productId: string;
  title?: string;
  frontLabel?: string;
  columns: number;
  maxPerOrder: number;
  rows: SeatRow[];
  tiers: SeatTier[];
}

export interface SeatHoldData {
  id: string;
  productId: string;
  seatIds: string[];
  status: "held" | "expired" | "released" | "converted";
  expiresAt: string;
}

export interface TimeSlotItem {
  id: string;
  time: string;
  remaining: number;
  label?: string;
  deposit?: Money | null;
}

export interface TimeSlotDay {
  date: string;
  slots: TimeSlotItem[];
}

export interface TimeSlotsData {
  productId: string;
  title?: string;
  location: { id: string; name: string };
  party: { min: number; max: number };
  days: TimeSlotDay[];
}

export interface BookingContact {
  name?: string;
  email: string;
  consent: boolean;
}

export interface BookingReceiptData {
  id: string;
  title?: string;
  status: "booked" | "confirmed" | "cancelled" | string;
  date?: string;
  time?: string;
  party?: number | string;
  locationName?: string;
  contact: { name?: string; email: string };
}

export interface CheckoutLineInput {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface CheckoutLineItem {
  productId: string;
  variantId?: string;
  title: string;
  variantTitle?: string;
  quantity: number;
  unitPrice?: Money;
  total: Money;
  image?: string | null;
}

export interface PriceChangeAlert {
  productId: string;
  field?: "price" | "stock" | "variant";
  was?: Money | string;
  now: Money | string;
  note?: string;
}

export interface CheckoutSessionData {
  id: string;
  protocol?: "ucp" | "shopify_permalink" | "stripe" | "direct";
  merchantName?: string;
  lines: CheckoutLineItem[];
  subtotal?: Money;
  tax?: Money;
  shipping?: Money;
  total: Money;
  continueUrl: string;
  verified?: boolean;
  checkNote?: string | null;
  priceChanges?: PriceChangeAlert[];
  /** Raw protocol payload surfaced in Dev mode (e.g. UCP CheckoutSession or Shopify cart args). */
  rawPayload?: Record<string, unknown>;
}

export interface OrderReceiptData {
  id: string;
  number: string;
  merchantName: string;
  issuedAt: string;
  status?: "paid" | "refunded" | "pending";
  lines: CheckoutLineItem[];
  total: Money;
  receiptUrl?: string | null;
}

export interface CommerceFacts {
  products: Record<string, CommerceProduct>;
  seats?: Record<string, SeatMapData>;
  holds?: Record<string, SeatHoldData>;
  slots?: Record<string, TimeSlotsData>;
  sizes?: Record<string, SizeChartData>;
  policies?: Record<string, PolicyData>;
}

export interface CommerceActions {
  onBuy?: (input: CheckoutLineInput) => void;
  onSay?: (text: string) => void;
  onWatch?: (productId: string) => void;
  onCheckout?: (lines: CheckoutLineInput[]) => void;
  onHoldSeats?: (input: { productId: string; seatIds: string[] }) => void;
  onBookSlot?: (input: {
    productId: string;
    slotId: string;
    locationId: string;
    party: number;
    date: string;
    time: string;
    contact: BookingContact;
  }) => void;
}

export type RenderMode = "consumer" | "dev";
