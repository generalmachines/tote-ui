import { Fragment } from "react";
import { resolveSpecRows } from "../lib/values.js";
import type {
  CheckoutLineInput,
  CommerceProduct,
  RenderMode,
  SpecRowConfig,
} from "../types/commerce.js";
import {
  DevFactsDrawer,
  PriceDisplay,
  ProductPhoto,
  SpecValue,
  VariantBuyBar,
} from "./primitives.js";

export interface SpecSheetProps {
  product: CommerceProduct;
  rows?: Array<SpecRowConfig | string>;
  title?: string;
  onBuy?: (input: CheckoutLineInput) => void;
  onSay?: (text: string) => void;
  disabled?: boolean;
  mode?: RenderMode;
  locale?: string;
  className?: string;
}

/**
 * Single-product technical spec sheet: extracts top numeric KPI stats with units into
 * headline stat tiles, renders remaining attributes as structured rows (bars, swatches,
 * chips, checks, stars), and finishes with a grounded Buy bar.
 */
export function SpecSheet({
  product,
  rows: rawRows,
  title,
  onBuy,
  onSay,
  disabled = false,
  mode = "consumer",
  locale = "en-US",
  className = "",
}: SpecSheetProps) {
  const rows = resolveSpecRows([product], rawRows);
  const isStat = (r: (typeof rows)[number]) =>
    r.readings[0]?.number !== undefined &&
    Boolean(r.readings[0]?.unit) &&
    (r.show === "bar" || r.show === "text");
  const stats = rows.filter(isStat).slice(0, 3);
  const rest = rows.filter((r) => !stats.includes(r));

  return (
    <section className={`tu-card tu-specs ${className}`}>
      <header className="tu-specs-head">
        <ProductPhoto product={product} size="sm" />
        <div className="tu-specs-title">
          <h3 className="tu-name tu-name-sm">{title ?? product.title}</h3>
          <PriceDisplay product={product} size="sm" locale={locale} />
        </div>
      </header>

      {stats.length > 0 && (
        <div className="tu-stats">
          {stats.map(({ row, readings }) => {
            const r = readings[0]!;
            return (
              <div key={row.key} className="tu-stat">
                <span className="tu-stat-n tu-num">
                  {new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(r.number!)}
                  <span className="tu-stat-u">{r.unit}</span>
                </span>
                <span className="tu-stat-l">{row.label}</span>
              </div>
            );
          })}
        </div>
      )}

      {rest.length > 0 && (
        <dl className="tu-dl">
          {rest.map(({ row, readings, show, max }) => (
            <Fragment key={row.key}>
              <dt>{row.label}</dt>
              <dd>
                <SpecValue
                  reading={readings[0] ?? null}
                  show={show === "bar" ? "text" : show}
                  max={max}
                />
              </dd>
            </Fragment>
          ))}
        </dl>
      )}

      <VariantBuyBar
        product={product}
        onBuy={onBuy}
        onSay={onSay}
        disabled={disabled}
        locale={locale}
      />

      <DevFactsDrawer mode={mode} label={`Specs · ${product.id}`} payload={product.attributes} />
    </section>
  );
}
