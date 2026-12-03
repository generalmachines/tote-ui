import { useState } from "react";
import { normalizeKey } from "../lib/values.js";
import type {
  CheckoutLineInput,
  CommerceProduct,
  RenderMode,
} from "../types/commerce.js";
import { DealGauge, DealVerdictBadge } from "./deal-gauge.js";
import {
  DevFactsDrawer,
  FactChip,
  PriceDisplay,
  ProductPhoto,
  StarRating,
  VariantBuyBar,
} from "./primitives.js";

export interface ProductPickProps {
  product: CommerceProduct;
  /** Short model-authored explanation of why this item fits (no prices). */
  reason?: string;
  /** Optional eyebrow badge (defaults to "Best match"). */
  badge?: string;
  /** Up to 4 attribute keys from `product.attributes` to surface as grounded chips. */
  highlights?: string[];
  onBuy?: (input: CheckoutLineInput) => void;
  onSay?: (text: string) => void;
  onWatch?: (productId: string) => void;
  watching?: boolean;
  disabled?: boolean;
  mode?: RenderMode;
  locale?: string;
  className?: string;
}

/**
 * Hero commerce recommendation card: grounded photo, title, subtitle/fabric, live price,
 * star rating & review snippet, deal verdict / gauge, selectable variant/size pills,
 * Buy/Checkout CTA, and optional Dev-mode facts inspector.
 */
export function ProductPick({
  product,
  reason,
  badge = "Best match",
  highlights,
  onBuy,
  onSay,
  onWatch,
  watching: controlledWatching,
  disabled = false,
  mode = "consumer",
  locale = "en-US",
  className = "",
}: ProductPickProps) {
  const [localWatching, setLocalWatching] = useState(false);
  const isWatching = controlledWatching ?? localWatching;

  const to = product.priceTo ?? product.priceFrom;
  const fixedPrice =
    product.priceFrom.amount === to.amount ||
    product.availability === "seats" ||
    product.availability === "slots";

  const deal = product.deal;

  return (
    <article className={`tu-card tu-pick ${className}`}>
      <div className="tu-pick-media">
        <ProductPhoto product={product} size="lg" />
        {deal?.verdict && (
          <div className="tu-pick-overlay">
            <DealVerdictBadge verdict={deal.verdict} note={deal.verdictNote} />
          </div>
        )}
      </div>

      <div className="tu-pick-body">
        <div className="tu-pick-top">
          <span className="tu-tag">{badge}</span>
          {(product.brand || product.store) && (
            <span className="tu-meta">
              {[product.brand, product.store !== product.brand ? product.store : null]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
        </div>

        <h3 className="tu-name">{product.title}</h3>
        {product.subtitle && <p className="tu-subtitle">{product.subtitle}</p>}

        {product.reviews && (
          <div className="tu-review-block">
            <StarRating value={product.reviews.rating} count={product.reviews.count} />
            {product.reviews.snippet && (
              <p className="tu-review-snippet">
                “{product.reviews.snippet}”
                {product.reviews.author && (
                  <span className="tu-meta"> — {product.reviews.author}</span>
                )}
              </p>
            )}
          </div>
        )}

        {reason && <p className="tu-reason">{reason}</p>}

        {deal?.verdict && (
          <div className="tu-pick-deal">
            <DealVerdictBadge verdict={deal.verdict} note={deal.verdictNote} showNote />
            {typeof deal.score === "number" && (
              <DealGauge score={deal.score} size="sm" showRangeCard={false} />
            )}
          </div>
        )}
        {deal?.reason && <p className="tu-meta">{deal.reason}</p>}

        {highlights && highlights.length > 0 && (
          <ul className="tu-facts">
            {highlights.slice(0, 4).map((k) => {
              const hit = Object.keys(product.attributes).find(
                (a) => normalizeKey(a) === normalizeKey(k),
              );
              return hit ? <FactChip key={k} product={product} attrKey={hit} /> : null;
            })}
          </ul>
        )}

        <div className="tu-pick-foot">
          <div className="tu-pick-price-row">
            {fixedPrice && <PriceDisplay product={product} size="lg" locale={locale} />}
            {onWatch && (
              <button
                type="button"
                className={`tu-btn tu-btn-ghost ${isWatching ? "tu-btn-active" : ""}`}
                aria-pressed={isWatching}
                disabled={disabled}
                onClick={() => {
                  setLocalWatching((v) => !v);
                  onWatch(product.id);
                }}
              >
                {isWatching ? "Watching price" : "Watch price"}
              </button>
            )}
          </div>

          <VariantBuyBar
            product={product}
            onBuy={onBuy}
            onSay={onSay}
            disabled={disabled}
            big
            locale={locale}
          />
        </div>

        <DevFactsDrawer mode={mode} label={`Facts · ${product.id}`} payload={product} />
      </div>
    </article>
  );
}
