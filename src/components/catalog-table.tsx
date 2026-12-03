import { useMemo, useState, type ReactNode } from "react";
import { autoSpecRows, resolveSpecRows } from "../lib/values.js";
import type {
  CheckoutLineInput,
  CommerceProduct,
  SpecRowConfig,
} from "../types/commerce.js";
import { PriceDisplay, ProductPhoto, SpecValue, StarRating } from "./primitives.js";

export interface CatalogTableProps {
  products: CommerceProduct[];
  columns?: Array<SpecRowConfig | string>;
  title?: string;
  onBuy?: (input: CheckoutLineInput) => void;
  onSay?: (text: string) => void;
  disabled?: boolean;
  locale?: string;
  className?: string;
}

/**
 * Sortable multi-product catalog table with product thumbnails, bar/star/swatch columns,
 * live prices, and per-row Buy/View buttons.
 */
export function CatalogTable({
  products,
  columns: rawCols,
  title,
  onBuy,
  onSay,
  disabled = false,
  locale = "en-US",
  className = "",
}: CatalogTableProps) {
  const cols = useMemo(() => {
    const specList =
      rawCols && rawCols.length > 0 ? rawCols : autoSpecRows(products, 4);
    return resolveSpecRows(products, specList);
  }, [products, rawCols]);

  const anyReviews =
    products.some((p) => p.reviews) &&
    !cols.some((c) => /rating|stars|review/i.test(c.row.key));

  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);

  const order = useMemo(() => {
    const idx = products.map((_, i) => i);
    if (!sort) return idx;
    const numOf = (i: number) => {
      if (sort.key === "price") return products[i]!.priceFrom.amount;
      if (sort.key === "__rating") return products[i]!.reviews?.rating;
      return cols.find((c) => c.row.key === sort.key)?.readings[i]?.number;
    };
    const txtOf = (i: number) =>
      cols.find((c) => c.row.key === sort.key)?.readings[i]?.text ?? "";

    return idx.sort((a, b) => {
      const x = numOf(a);
      const y = numOf(b);
      if (x !== undefined && y !== undefined) return (x - y) * sort.dir;
      if (x !== undefined) return -1;
      if (y !== undefined) return 1;
      return txtOf(a).localeCompare(txtOf(b)) * sort.dir;
    });
  }, [products, cols, sort]);

  if (products.length === 0) return null;

  const toggleSort = (key: string) =>
    setSort((cur) =>
      cur?.key === key ? { key, dir: cur.dir === 1 ? -1 : 1 } : { key, dir: 1 },
    );

  const headerCell = (key: string, label: string): ReactNode => (
    <th
      key={key}
      scope="col"
      aria-sort={
        sort?.key === key
          ? sort.dir === 1
            ? "ascending"
            : "descending"
          : "none"
      }
    >
      <button type="button" className="tu-th" onClick={() => toggleSort(key)}>
        <span>{label}</span>
        <span className="tu-sort" aria-hidden="true">
          {sort?.key === key ? (sort.dir === 1 ? "↑" : "↓") : "↕"}
        </span>
      </button>
    </th>
  );

  return (
    <section className={`tu-card tu-table-card ${className}`}>
      {title && <h3 className="tu-section-label">{title}</h3>}
      <div className="tu-table-wrap" tabIndex={0}>
        <table className="tu-table">
          <thead>
            <tr>
              <th scope="col">Item</th>
              {anyReviews && headerCell("__rating", "Rating")}
              {cols.map((c) => headerCell(c.row.key, c.row.label))}
              {headerCell("price", "Price")}
              <th scope="col">
                <span className="tu-sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {order.map((i) => {
              const p = products[i]!;
              const bookable =
                p.availability === "seats" || p.availability === "slots";
              const multiVariant = p.variants.length > 1;
              return (
                <tr key={p.id}>
                  <th scope="row">
                    <span className="tu-td-item">
                      <ProductPhoto product={p} size="sm" />
                      <span className="tu-td-title">{p.title}</span>
                    </span>
                  </th>
                  {anyReviews && (
                    <td>
                      {p.reviews ? (
                        <StarRating value={p.reviews.rating} count={p.reviews.count} />
                      ) : (
                        <span className="tu-nil">—</span>
                      )}
                    </td>
                  )}
                  {cols.map((c) => (
                    <td key={c.row.key}>
                      <SpecValue
                        reading={c.readings[i] ?? null}
                        show={c.show}
                        max={c.max}
                        best={c.best === i}
                      />
                    </td>
                  ))}
                  <td>
                    <PriceDisplay
                      product={p}
                      size="sm"
                      locale={locale}
                      showStrike={false}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="tu-mini-btn"
                      disabled={disabled || p.availability === "out_of_stock"}
                      onClick={() => {
                        if (bookable || multiVariant) {
                          onSay?.(`Tell me more about ${p.title}`);
                        } else {
                          onBuy?.({
                            productId: p.id,
                            ...(p.variants[0] ? { variantId: p.variants[0].id } : {}),
                            quantity: 1,
                          });
                        }
                      }}
                    >
                      {bookable || multiVariant ? "View" : "Buy"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
