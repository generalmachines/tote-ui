import { money } from "../lib/format.js";
import type { DealInfo, DealVerdict, Money } from "../types/commerce.js";

/**
 * Unified DealGauge — combines Tote MCP's semicircle DealScore SVG gauge with Tote Consumer's
 * 90-day price range meter, drop % badge, honest verdict badge (Lowest price / Fair price / Fake sale),
 * and sourced reason line. Never invents scores or history when evidence is absent.
 */

export function dealBand(score: number): { band: "bad" | "fair" | "great"; label: string } {
  if (score >= 70) return { band: "great", label: "Great deal" };
  if (score >= 40) return { band: "fair", label: "Fair" };
  return { band: "bad", label: "Overpriced" };
}

export function dealGaugeAria(score: number): string {
  return `Deal score ${score} of 100, ${dealBand(score).label.toLowerCase()}`;
}

export const VERDICT_COPY: Record<
  DealVerdict,
  { label: string; tone: "good" | "neutral" | "warn" | "bad" }
> = {
  lowest: { label: "Lowest price", tone: "good" },
  good: { label: "Good deal", tone: "good" },
  fair: { label: "Fair price", tone: "neutral" },
  fake_was: { label: "Fake sale", tone: "warn" },
  overpriced: { label: "Overpriced", tone: "bad" },
};

export function DealVerdictBadge({
  verdict,
  note,
  showNote = false,
}: {
  verdict?: DealVerdict | null;
  note?: string | null;
  showNote?: boolean;
}) {
  if (!verdict) return null;
  const meta = VERDICT_COPY[verdict];
  return (
    <span className="tu-verdict-wrap">
      <span
        className={`tu-verdict tu-verdict-${meta.tone}`}
        title={note ?? undefined}
        aria-label={note ? `${meta.label}, ${note}` : meta.label}
      >
        {meta.label}
      </span>
      {showNote && note && <span className="tu-verdict-note">{note}</span>}
    </span>
  );
}

const RADIUS = 40;
const ARC_PATH = `M ${50 - RADIUS} 50 A ${RADIUS} ${RADIUS} 0 0 1 ${50 + RADIUS} 50`;
const BANDS = [
  { band: "bad", from: 0, to: 39 },
  { band: "fair", from: 40, to: 69 },
  { band: "great", from: 70, to: 100 },
] as const;

export interface DealGaugeProps {
  /** 0–100 DealScore for the semicircle SVG gauge. */
  score?: number | null;
  /** Compact or medium SVG gauge size. */
  size?: "sm" | "md";
  /** Full deal object (90-day range, verdict, usual/was price, drop %, reason). */
  deal?: DealInfo | null;
  /** Current live price (enables the 90-day price range meter when lowest90d/highest90d or usualPrice are present). */
  currentPrice?: Money | null;
  /** Render the expanded 90-day price meter + verdict card when true (default true when `deal` is passed). */
  showRangeCard?: boolean;
  locale?: string;
  className?: string;
}

export function DealGauge({
  score: directScore,
  size = "md",
  deal,
  currentPrice,
  showRangeCard,
  locale = "en-US",
  className = "",
}: DealGaugeProps) {
  const rawScore = directScore ?? deal?.score;
  const hasScore = typeof rawScore === "number" && Number.isFinite(rawScore);
  const clamped = hasScore ? Math.max(0, Math.min(100, Math.round(rawScore))) : null;
  const bandInfo = clamped !== null ? dealBand(clamped) : null;
  const angle = clamped !== null ? (Math.PI * clamped) / 100 : 0;

  const verdict = deal?.verdict ?? null;
  const fake = verdict === "fake_was";
  const refPrice = fake ? deal?.wasPrice : (deal?.usualPrice ?? deal?.wasPrice);
  const computedDrop =
    deal?.dropPct ??
    (currentPrice && refPrice && refPrice.amount > currentPrice.amount
      ? Math.round(((refPrice.amount - currentPrice.amount) / refPrice.amount) * 100)
      : null);

  const low = deal?.lowest90d ?? null;
  const high = deal?.highest90d ?? deal?.usualPrice ?? deal?.wasPrice ?? null;
  const hasRange = Boolean(currentPrice && low && high && high.amount > low.amount);

  const shouldShowCard =
    showRangeCard ?? Boolean(deal && (verdict || hasRange || deal.reason || computedDrop));

  const gaugeSvg =
    clamped !== null && bandInfo ? (
      <span
        className={`tu-dg tu-dg-${size} ${!shouldShowCard ? className : ""}`}
        role="img"
        aria-label={dealGaugeAria(clamped)}
      >
        <svg viewBox="0 0 100 58" aria-hidden="true">
          {BANDS.map((b) => (
            <path
              key={b.band}
              d={ARC_PATH}
              pathLength={100}
              className={`tu-dg-track tu-dg-${b.band}`}
              strokeDasharray={`0 ${b.from} ${b.to - b.from} 100`}
            />
          ))}
          {clamped > 0 && (
            <path
              d={ARC_PATH}
              pathLength={100}
              className={`tu-dg-val tu-dg-${bandInfo.band}`}
              strokeDasharray={`${clamped} 100`}
            />
          )}
          <circle
            cx={50 - RADIUS * Math.cos(angle)}
            cy={50 - RADIUS * Math.sin(angle)}
            r={5}
            className={`tu-dg-knob tu-dg-${bandInfo.band}`}
          />
        </svg>
        <span className="tu-dg-num tu-num" aria-hidden="true">
          {clamped}
        </span>
        <span className={`tu-dg-label tu-dg-${bandInfo.band}`} aria-hidden="true">
          {bandInfo.label}
        </span>
      </span>
    ) : null;

  if (!shouldShowCard) {
    return gaugeSvg;
  }

  const rangePosPct =
    hasRange && currentPrice && low && high
      ? Math.max(0, Math.min(100, ((currentPrice.amount - low.amount) / (high.amount - low.amount)) * 100))
      : 0;
  const usualPosPct =
    hasRange && deal?.usualPrice && low && high
      ? Math.max(0, Math.min(100, ((deal.usualPrice.amount - low.amount) / (high.amount - low.amount)) * 100))
      : null;

  return (
    <section
      className={`tu-card tu-deal-card ${className}`}
      aria-label="90-day price analysis"
    >
      <div className="tu-deal-top">
        <div className="tu-deal-meta">
          <div className="tu-deal-badges">
            <DealVerdictBadge verdict={verdict} note={deal?.verdictNote} showNote />
            {!fake && computedDrop !== null && computedDrop >= 5 && (
              <span className="tu-drop-pill tu-num">-{computedDrop}% vs usual</span>
            )}
          </div>
          {currentPrice && (
            <div className="tu-deal-prices tu-num">
              <span className="tu-price tu-price-lg">{money(currentPrice, locale)}</span>
              {refPrice && refPrice.amount > currentPrice.amount && (
                <s className={`tu-price-was ${fake ? "tu-price-fake" : ""}`}>
                  {money(refPrice, locale)}
                </s>
              )}
            </div>
          )}
          {deal?.reason && (
            <p className={`tu-deal-reason ${fake ? "tu-text-bad" : ""}`}>{deal.reason}</p>
          )}
        </div>
        {gaugeSvg}
      </div>

      {hasRange && low && high && currentPrice && (
        <div className="tu-range-meter">
          <div className="tu-range-head">
            <span>90-day price range</span>
            {deal?.usualPrice && (
              <span className="tu-num">Usual {money(deal.usualPrice, locale)}</span>
            )}
          </div>
          <div
            className="tu-range-track"
            role="meter"
            aria-label="Current price within 90-day range"
            aria-valuemin={low.amount}
            aria-valuemax={high.amount}
            aria-valuenow={currentPrice.amount}
          >
            <span className="tu-range-fill" style={{ width: `${rangePosPct}%` }} />
            {usualPosPct !== null && (
              <span
                className="tu-range-usual"
                style={{ left: `${usualPosPct}%` }}
                title={`Usual: ${money(deal!.usualPrice!, locale)}`}
              />
            )}
            <span
              className="tu-range-dot"
              style={{ left: `${rangePosPct}%` }}
              title={`Now: ${money(currentPrice, locale)}`}
            />
          </div>
          <div className="tu-range-ends tu-num">
            <span>Low {money(low, locale)}</span>
            <span>High {money(high, locale)}</span>
          </div>
        </div>
      )}
    </section>
  );
}
