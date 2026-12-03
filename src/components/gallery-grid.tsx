import { useState } from "react";
import type { CheckoutLineInput, CommerceProduct } from "../types/commerce.js";
import { PriceDisplay, ProductPhoto, StarRating, VariantBuyBar } from "./primitives.js";

export interface GalleryGridProps {
  products: CommerceProduct[];
  title?: string;
  onBuy?: (input: CheckoutLineInput) => void;
  onSay?: (text: string) => void;
  disabled?: boolean;
  locale?: string;
  className?: string;
}

/**
 * Visual editorial photo grid for categories chosen by eye (apparel, cinema, food, decor).
 * Tapping a tile opens an inline grounded detail drawer with blurb, variants, and Buy CTA.
 */
export function GalleryGrid({
  products,
  title,
  onBuy,
  onSay,
  disabled = false,
  locale = "en-US",
  className = "",
}: GalleryGridProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  if (products.length === 0) return null;

  const chosen = products.find((p) => p.id === selectedId) ?? null;

  return (
    <section className={`tu-gallery ${className}`}>
      {title && <h3 className="tu-section-label">{title}</h3>}
      <div
        className="tu-tiles"
        style={{ ["--tu-cols" as string]: Math.min(Math.max(products.length, 1), 4) }}
      >
        {products.map((p) => {
          const active = selectedId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              className={`tu-tile ${active ? "tu-tile-on" : ""}`}
              aria-pressed={active}
              onClick={() => setSelectedId(active ? null : p.id)}
            >
              <ProductPhoto product={p} size="tile" />
              <span className="tu-tile-name">{p.title}</span>
              {p.subtitle && <span className="tu-tile-sub">{p.subtitle}</span>}
              <div className="tu-tile-foot">
                <PriceDisplay product={p} size="sm" locale={locale} showStrike={false} />
                {p.reviews && <StarRating value={p.reviews.rating} />}
              </div>
            </button>
          );
        })}
      </div>

      {chosen && (
        <div className="tu-card tu-gallery-detail">
          <div className="tu-gallery-detail-copy">
            <h4 className="tu-name tu-name-sm">{chosen.title}</h4>
            {chosen.subtitle && <p className="tu-subtitle">{chosen.subtitle}</p>}
            {chosen.blurb && <p className="tu-reason">{chosen.blurb}</p>}
          </div>
          <VariantBuyBar
            product={chosen}
            onBuy={onBuy}
            onSay={onSay}
            disabled={disabled}
            locale={locale}
          />
        </div>
      )}
    </section>
  );
}
