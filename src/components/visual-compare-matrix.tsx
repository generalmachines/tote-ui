import { resolveSpecRows } from "../lib/values.js";
import type {
  CheckoutLineInput,
  CommerceProduct,
  RenderMode,
  SpecRowConfig,
} from "../types/commerce.js";
import { DealVerdictBadge } from "./deal-gauge.js";
import {
  DevFactsDrawer,
  PriceDisplay,
  ProductPhoto,
  SpecValue,
  StarRating,
  VariantBuyBar,
} from "./primitives.js";

export interface VisualCompareMatrixProps {
  products: CommerceProduct[];
  /** Spec rows to compare (bars, stars, swatches, chips, checks, or auto-detected). */
  rows?: Array<SpecRowConfig | string>;
  /** Highlighted recommended / best-value product ID. */
  pickId?: string;
  /** Label shown above the winning column (default "Best value"). */
  pickLabel?: string;
  /** Optional one-sentence trade-off summary below the matrix. */
  verdict?: string;
  onBuy?: (input: CheckoutLineInput) => void;
  onSay?: (text: string) => void;
  disabled?: boolean;
  mode?: RenderMode;
  locale?: string;
  className?: string;
}

/**
 * Visual side-by-side product comparison matrix with product photos, live prices (cheapest highlighted),
 * star ratings & review counts, deal verdicts, visual spec bars/swatches/chips/checks, winner column
 * highlight, selectable size/variant pills, and direct Buy CTAs.
 */
export function VisualCompareMatrix({
  products,
  rows: rawRows,
  pickId,
  pickLabel = "Best match",
  verdict,
  onBuy,
  onSay,
  disabled = false,
  mode = "consumer",
  locale = "en-US",
  className = "",
}: VisualCompareMatrixProps) {
  if (products.length === 0) return null;

  const resolvedRows = resolveSpecRows(products, rawRows);
  const pickIndex = pickId ? products.findIndex((p) => p.id === pickId) : -1;
  const cheapest = Math.min(...products.map((p) => p.priceFrom.amount));
  const hasPriceSpread = products.some((p) => p.priceFrom.amount !== cheapest);
  const anyReviews = products.some((p) => p.reviews);
  const anyDeals = products.some((p) => p.deal?.verdict);
  const topRating = Math.max(...products.map((p) => p.reviews?.rating ?? -1));
  const hasRatingSpread =
    anyReviews && products.some((p) => (p.reviews?.rating ?? -1) !== topRating);

  const colCls = (i: number) => `tu-cc ${i === pickIndex ? "tu-cc-pick" : ""}`;

  return (
    <section className={`tu-card tu-compare ${className}`}>
      <div className="tu-cmp-wrap" tabIndex={0}>
        <div
          className="tu-cmp"
          role="table"
          aria-label={`Comparing ${products.map((p) => p.title).join(", ")}`}
          style={{ ["--tu-cols" as string]: products.length }}
        >
          {/* Header row: winner tag, product photo, title, store, live price */}
          <div className="tu-cr tu-cr-head" role="row">
            <span className="tu-cl" role="columnheader" />
            {products.map((p, i) => {
              const isCheapest = hasPriceSpread && p.priceFrom.amount === cheapest;
              return (
                <span key={p.id} className={colCls(i)} role="columnheader">
                  <span className="tu-ctag">
                    {i === pickIndex ? <span className="tu-tag">{pickLabel}</span> : null}
                  </span>
                  <ProductPhoto product={p} size="md" />
                  <span className="tu-cname">{p.title}</span>
                  {p.store && <span className="tu-meta">{p.store}</span>}
                  <span className={`tu-cprice ${isCheapest ? "tu-cprice-low" : ""}`}>
                    <PriceDisplay product={p} size="md" locale={locale} />
                  </span>
                </span>
              );
            })}
          </div>

          {/* Grounded rating & review count row */}
          {anyReviews && (
            <div className="tu-cr" role="row">
              <span className="tu-cl" role="rowheader">
                Rating
              </span>
              {products.map((p, i) => (
                <span key={p.id} className={colCls(i)} role="cell">
                  {p.reviews ? (
                    <span className="tu-with-best">
                      <StarRating value={p.reviews.rating} count={p.reviews.count} />
                      {hasRatingSpread && p.reviews.rating === topRating && (
                        <span className="tu-best-badge">Top rated</span>
                      )}
                    </span>
                  ) : (
                    <span className="tu-nil">No reviews</span>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* Grounded deal verdict row */}
          {anyDeals && (
            <div className="tu-cr" role="row">
              <span className="tu-cl" role="rowheader">
                Price check
              </span>
              {products.map((p, i) => (
                <span key={p.id} className={colCls(i)} role="cell">
                  {p.deal?.verdict ? (
                    <DealVerdictBadge
                      verdict={p.deal.verdict}
                      note={p.deal.verdictNote}
                      showNote
                    />
                  ) : (
                    <span className="tu-nil">—</span>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* Dynamic spec rows with bars / swatches / chips / checks / stars */}
          {resolvedRows.map(({ row, readings, show, max, best }) => (
            <div key={row.key} className="tu-cr" role="row">
              <span className="tu-cl" role="rowheader">
                {row.label}
              </span>
              {readings.map((reading, i) => (
                <span key={products[i]!.id} className={colCls(i)} role="cell">
                  <SpecValue reading={reading} show={show} max={max} best={i === best} />
                </span>
              ))}
            </div>
          ))}

          {/* Variant pills + direct Buy CTA row */}
          <div className="tu-cr tu-cr-act" role="row">
            <span className="tu-cl" role="rowheader" />
            {products.map((p, i) => (
              <span key={p.id} className={colCls(i)} role="cell">
                <VariantBuyBar
                  product={p}
                  onBuy={onBuy}
                  onSay={onSay}
                  disabled={disabled}
                  quiet={pickIndex >= 0 && i !== pickIndex}
                  locale={locale}
                />
              </span>
            ))}
          </div>
        </div>
      </div>

      {verdict && <p className="tu-cmp-verdict">{verdict}</p>}
      <div className="tu-cmp-dev">
        <DevFactsDrawer
          mode={mode}
          label={`Compared products (${products.length})`}
          payload={products.map((p) => ({ id: p.id, title: p.title, priceFrom: p.priceFrom, attributes: p.attributes }))}
        />
      </div>
    </section>
  );
}
