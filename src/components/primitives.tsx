import { useState, type ReactNode } from "react";
import { compactCount, fromPrice, money } from "../lib/format.js";
import { colorOf, labelOf, readAttr, type Reading, type SpecShow } from "../lib/values.js";
import type {
  CheckoutLineInput,
  CommerceProduct,
  RenderMode,
  SourceCitation,
} from "../types/commerce.js";

/** Clean product image with graceful monogram fallback. */
export function ProductPhoto({
  product,
  size = "md",
}: {
  product: Pick<CommerceProduct, "title" | "image" | "category">;
  size?: "sm" | "md" | "lg" | "tile";
}) {
  const [failed, setFailed] = useState(false);
  if (product.image && !failed) {
    return (
      <span className={`tu-photo tu-photo-${size}`}>
        <img
          src={product.image}
          alt={product.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }
  return (
    <span className={`tu-photo tu-photo-${size} tu-photo-empty`} aria-hidden="true">
      <span>{product.title.trim()[0]?.toUpperCase() ?? "?"}</span>
    </span>
  );
}

/** Grounded price block with optional struck was/usual price and discount percentage. */
export function PriceDisplay({
  product,
  size = "md",
  locale = "en-US",
  showStrike = true,
}: {
  product: CommerceProduct;
  size?: "sm" | "md" | "lg";
  locale?: string;
  showStrike?: boolean;
}) {
  const fp = fromPrice(product, locale);
  const deal = product.deal;
  const fake = deal?.verdict === "fake_was";
  const refPrice = fake
    ? deal?.wasPrice
    : (deal?.wasPrice ?? deal?.usualPrice);
  const hasStrike =
    showStrike && refPrice && refPrice.amount > product.priceFrom.amount;
  const pct =
    deal?.dropPct ??
    (hasStrike
      ? Math.round(((refPrice.amount - product.priceFrom.amount) / refPrice.amount) * 100)
      : null);

  return (
    <span className={`tu-price tu-price-${size} tu-num`}>
      {fp.prefix && <span className="tu-price-from">{fp.prefix}</span>}
      <span className="tu-price-now">{fp.price}</span>
      {hasStrike && (
        <s className={`tu-price-was ${fake ? "tu-price-fake" : ""}`}>
          {money(refPrice, locale)}
        </s>
      )}
      {!fake && pct !== null && pct >= 5 && (
        <span className="tu-price-off">-{pct}%</span>
      )}
    </span>
  );
}

/** Star rating bar + numeric score + optional review count. */
export function StarRating({
  value,
  count,
}: {
  value: number;
  count?: number;
}) {
  const clamped = Math.max(0, Math.min(5, value));
  const pct = (clamped / 5) * 100;
  return (
    <span
      className="tu-stars"
      role="img"
      aria-label={
        count
          ? `${clamped} out of 5 based on ${count} reviews`
          : `${clamped} out of 5`
      }
    >
      <span className="tu-stars-track" style={{ ["--tu-fill" as string]: `${pct}%` }} />
      <span className="tu-stars-n tu-num">{clamped.toFixed(1).replace(/\.0$/, "")}</span>
      {count !== undefined && (
        <span className="tu-stars-count tu-num">({compactCount(count)})</span>
      )}
    </span>
  );
}

/** Missing-fact fallback when an LLM references an ID not returned by merchant tools. */
export function MissingFact({ id }: { id: string }) {
  return (
    <p className="tu-missing" role="status">
      “{id}” isn’t in this store’s verified results.
    </p>
  );
}

const CTA_LABELS: Record<string, string> = {
  buy: "Buy",
  book: "Book",
  rent: "Rent",
  reserve: "Reserve",
  quote: "Get a quote",
  lead: "Ask about this",
};

function shortVariantLabel(product: CommerceProduct, variantTitle: string): string {
  return (
    variantTitle
      .replace(`${product.title} · `, "")
      .replace(`${product.title} - `, "")
      .replace(product.title, "")
      .trim() || variantTitle
  );
}

function optionGroups(product: CommerceProduct): string[][] | null {
  if (product.variants.length < 4) return null;
  const split = product.variants.map((v) => shortVariantLabel(product, v.title).split(" / "));
  const dims = split[0]?.length ?? 0;
  if (dims < 2 || dims > 3 || split.some((p) => p.length !== dims)) return null;
  return Array.from({ length: dims }, (_, d) => [...new Set(split.map((p) => p[d]!))]);
}

/** Interactive variant/size selector + grounded Buy/Checkout button. */
export function VariantBuyBar({
  product,
  onBuy,
  onSay,
  disabled = false,
  label,
  quiet = false,
  big = false,
  locale = "en-US",
  selectedVariantId,
  onSelectVariant,
}: {
  product: CommerceProduct;
  onBuy?: (input: CheckoutLineInput) => void;
  onSay?: (text: string) => void;
  disabled?: boolean;
  label?: string;
  quiet?: boolean;
  big?: boolean;
  locale?: string;
  selectedVariantId?: string;
  onSelectVariant?: (variantId: string) => void;
}) {
  const firstOpen = product.variants.find((v) => v.available) ?? product.variants[0];
  const [internalVariant, setInternalVariant] = useState<string | undefined>(firstOpen?.id);
  const activeId = selectedVariantId ?? internalVariant;
  const setVariant = (id: string | undefined) => {
    setInternalVariant(id);
    if (id && onSelectVariant) onSelectVariant(id);
  };
  const chosen = product.variants.find((v) => v.id === activeId);
  const btnCls = `tu-btn ${quiet ? "tu-btn-secondary" : "tu-btn-primary"} ${big ? "tu-btn-lg" : ""}`;

  if (product.availability === "seats") {
    return (
      <div className="tu-buy">
        <button
          type="button"
          className={btnCls}
          disabled={disabled}
          onClick={() => onSay?.(`Show me the seats for ${product.title}`)}
        >
          Choose seats
        </button>
      </div>
    );
  }

  if (product.availability === "slots") {
    return (
      <div className="tu-buy">
        <button
          type="button"
          className={btnCls}
          disabled={disabled}
          onClick={() => onSay?.(`What times are available for ${product.title}?`)}
        >
          See times
        </button>
      </div>
    );
  }

  const many = product.variants.length > 1;
  const to = product.priceTo ?? product.priceFrom;
  const varies = product.priceFrom.amount !== to.amount;
  const cta = label ?? CTA_LABELS[product.transactionMode ?? "buy"] ?? "Buy";
  const groups = optionGroups(product);
  const useChips =
    many &&
    !groups &&
    product.variants.length <= 8 &&
    product.variants.every((v) => shortVariantLabel(product, v.title).length <= 18);
  const parts = chosen ? shortVariantLabel(product, chosen.title).split(" / ") : [];

  const chooseDim = (dim: number, value: string) => {
    const want = parts.map((p, i) => (i === dim ? value : p));
    const withVal = product.variants.filter(
      (v) => shortVariantLabel(product, v.title).split(" / ")[dim] === value,
    );
    const exact = withVal.find((v) =>
      shortVariantLabel(product, v.title)
        .split(" / ")
        .every((p, i) => p === want[i]),
    );
    const next =
      exact?.available ? exact : withVal.find((v) => v.available) ?? exact ?? withVal[0];
    setVariant(next?.id);
  };

  const soldOut =
    product.availability === "out_of_stock" ||
    (chosen ? !chosen.available : product.variants.length > 0);

  return (
    <div className="tu-buy">
      {groups?.map((values, dim) =>
        values.length > 14 ? (
          <select
            key={dim}
            className="tu-select"
            aria-label={`Option ${dim + 1} for ${product.title}`}
            value={parts[dim] ?? ""}
            onChange={(e) => chooseDim(dim, e.target.value)}
          >
            {values.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        ) : (
          <div
            key={dim}
            className="tu-variants"
            role="radiogroup"
            aria-label={`Option ${dim + 1} for ${product.title}`}
          >
            {values.map((v) => {
              const open = product.variants.some(
                (x) =>
                  x.available && shortVariantLabel(product, x.title).split(" / ")[dim] === v,
              );
              return (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={parts[dim] === v}
                  className="tu-variant"
                  disabled={!open}
                  onClick={() => chooseDim(dim, v)}
                >
                  {v}
                </button>
              );
            })}
          </div>
        ),
      )}

      {useChips && (
        <div className="tu-variants" role="radiogroup" aria-label={`Option for ${product.title}`}>
          {product.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={v.id === activeId}
              className="tu-variant"
              disabled={!v.available}
              onClick={() => setVariant(v.id)}
            >
              {shortVariantLabel(product, v.title)}
            </button>
          ))}
        </div>
      )}

      {many && !useChips && !groups && (
        <select
          className="tu-select"
          aria-label={`Option for ${product.title}`}
          value={activeId ?? ""}
          onChange={(e) => setVariant(e.target.value)}
        >
          {product.variants.map((v) => (
            <option key={v.id} value={v.id} disabled={!v.available}>
              {shortVariantLabel(product, v.title)}
              {varies ? ` · ${money(v.price, locale)}` : ""}
              {v.available ? "" : " (sold out)"}
            </option>
          ))}
        </select>
      )}

      <div className="tu-buy-row">
        {many && varies && chosen && (
          <span className={`tu-price tu-price-${big ? "lg" : "md"} tu-num`}>
            {money(chosen.price, locale)}
          </span>
        )}
        {product.checkoutUrl && !onBuy ? (
          <a
            className={btnCls}
            href={product.checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${cta} ${product.title}`}
          >
            {soldOut ? "Sold out" : cta}
          </a>
        ) : (
          <button
            type="button"
            className={btnCls}
            disabled={disabled || soldOut}
            aria-label={`${cta} ${product.title}`}
            onClick={() =>
              onBuy?.({
                productId: product.id,
                ...(activeId ? { variantId: activeId } : {}),
                quantity: 1,
              })
            }
          >
            {soldOut ? "Sold out" : cta}
          </button>
        )}
      </div>
    </div>
  );
}

/** Render one spec value as text, bar, stars, chips, color swatches, or checkmark. */
export function SpecValue({
  reading,
  show,
  max,
  best,
}: {
  reading: Reading | null;
  show: SpecShow;
  max?: number;
  best?: boolean;
}): ReactNode {
  if (!reading) return <span className="tu-nil">Not listed</span>;
  const bestBadge = best ? <span className="tu-best-badge">Best</span> : null;

  if (show === "stars" && reading.number !== undefined) {
    return (
      <span className="tu-with-best">
        <StarRating value={reading.number} />
        {bestBadge}
      </span>
    );
  }
  if (show === "check" && reading.bool !== undefined) {
    return (
      <span className={`tu-check ${reading.bool ? "tu-check-yes" : "tu-check-no"}`}>
        {reading.bool ? "Yes" : "No"}
      </span>
    );
  }
  if (show === "bar" && reading.number !== undefined && max && max > 0) {
    const widthPct = Math.max(4, Math.min(100, (reading.number / max) * 100));
    return (
      <span className={`tu-barcell ${best ? "tu-barcell-best" : ""}`}>
        <span className="tu-with-best">
          <span className="tu-barval tu-num">{reading.text}</span>
          {bestBadge}
        </span>
        <span className="tu-bar" aria-hidden="true">
          <i style={{ width: `${widthPct}%` }} />
        </span>
      </span>
    );
  }

  const items = reading.list ?? (show === "swatch" || show === "chips" ? [reading.text] : null);
  if (show === "swatch" && items) {
    return (
      <span className="tu-swatches">
        {items.slice(0, 6).map((c) => {
          const css = colorOf(c);
          return css ? (
            <span key={c} className="tu-swatch" title={c} style={{ background: css }}>
              <span className="tu-sr-only">{c}</span>
            </span>
          ) : (
            <span key={c} className="tu-minichip">
              {c}
            </span>
          );
        })}
        {items.length > 6 && <span className="tu-more">+{items.length - 6}</span>}
      </span>
    );
  }
  if (show === "chips" && items) {
    return (
      <span className="tu-minichips">
        {items.slice(0, 8).map((c) => (
          <span key={c} className="tu-minichip">
            {c}
          </span>
        ))}
        {items.length > 8 && <span className="tu-more">+{items.length - 8}</span>}
      </span>
    );
  }

  return (
    <span className="tu-with-best">
      <span className={`tu-val ${best ? "tu-val-best" : ""} ${reading.number !== undefined ? "tu-num" : ""}`}>
        {reading.text}
      </span>
      {bestBadge}
    </span>
  );
}

/** Compact key-fact chip sourced straight from `product.attributes`. */
export function FactChip({ product, attrKey }: { product: CommerceProduct; attrKey: string }) {
  const reading = readAttr(product.attributes[attrKey], attrKey);
  if (!reading) return null;
  return (
    <li className="tu-fact">
      <span className="tu-fact-k">{labelOf(attrKey)}</span>
      <span className="tu-fact-v">{reading.text}</span>
    </li>
  );
}

/** Grounded source citation link or plain label. */
export function SourceCitationLink({
  citation,
  prefix = "Source: ",
}: {
  citation?: SourceCitation | null;
  prefix?: string;
}) {
  if (!citation) return null;
  return (
    <div className="tu-source">
      <span>{prefix}</span>
      {citation.url ? (
        <a href={citation.url} target="_blank" rel="noopener noreferrer">
          {citation.label}
        </a>
      ) : (
        <span>{citation.label}</span>
      )}
    </div>
  );
}

/** Collapsible Dev-mode inspector exposing the exact grounded facts payload. */
export function DevFactsDrawer({
  mode,
  label = "Grounded Facts (Dev)",
  payload,
}: {
  mode?: RenderMode;
  label?: string;
  payload: unknown;
}) {
  const [open, setOpen] = useState(false);
  if (mode !== "dev") return null;
  return (
    <div className="tu-dev-drawer">
      <button
        type="button"
        className="tu-dev-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="tu-dev-dot" aria-hidden="true" />
        <span>{label}</span>
        <span className="tu-dev-chev">{open ? "Hide" : "Inspect JSON"}</span>
      </button>
      {open && (
        <pre className="tu-dev-pre">
          <code>{JSON.stringify(payload, null, 2)}</code>
        </pre>
      )}
    </div>
  );
}
