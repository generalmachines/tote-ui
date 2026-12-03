import { useState } from "react";
import { money } from "../lib/format.js";
import type {
  CheckoutLineInput,
  CheckoutLineItem,
  CheckoutSessionData,
  Money,
  OrderReceiptData,
  PriceChangeAlert,
  RenderMode,
} from "../types/commerce.js";

function formatAlertVal(val: Money | string, locale: string): string {
  return typeof val === "string" ? val : money(val, locale);
}

function CheckoutLines({
  lines,
  locale,
}: {
  lines: CheckoutLineItem[];
  locale: string;
}) {
  return (
    <ul className="tu-lines">
      {lines.map((line) => (
        <li key={`${line.productId}:${line.variantId ?? ""}`}>
          <span className="tu-line-label">
            <span>{line.title}</span>
            {line.variantTitle && <span className="tu-meta"> ({line.variantTitle})</span>}
            <span className="tu-meta"> × {line.quantity}</span>
          </span>
          <span className="tu-num">{money(line.total, locale)}</span>
        </li>
      ))}
    </ul>
  );
}

export interface CheckoutConfirmProps {
  lines: CheckoutLineInput[];
  titles: Record<string, string>;
  onAnswer: (approved: boolean) => void;
  answered?: boolean;
  className?: string;
}

/**
 * Deterministic human-in-the-loop confirmation gate before starting a checkout session.
 */
export function CheckoutConfirm({
  lines,
  titles,
  onAnswer,
  answered = false,
  className = "",
}: CheckoutConfirmProps) {
  return (
    <section className={`tu-card tu-txn ${className}`} aria-label="Confirm checkout">
      <h3 className="tu-name tu-name-sm">Start checkout?</h3>
      <ul className="tu-lines">
        {lines.map((line) => (
          <li key={`${line.productId}:${line.variantId ?? ""}`}>
            <span>
              {(line.variantId ? titles[line.variantId] : undefined) ??
                titles[line.productId] ??
                line.productId}
            </span>
            <span className="tu-meta">× {line.quantity}</span>
          </li>
        ))}
      </ul>
      {!answered && (
        <div className="tu-bar-actions">
          <button
            type="button"
            className="tu-btn tu-btn-primary"
            onClick={() => onAnswer(true)}
          >
            Confirm and continue
          </button>
          <button
            type="button"
            className="tu-btn tu-btn-ghost"
            onClick={() => onAnswer(false)}
          >
            Not now
          </button>
        </div>
      )}
      <p className="tu-fine">
        The store re-checks live price and stock before you pay.
      </p>
    </section>
  );
}

export interface CheckoutHandoffProps {
  checkout: CheckoutSessionData;
  /** Additional or overriding price/stock change alerts. */
  priceChanges?: PriceChangeAlert[];
  /** Consumer vs Dev payload inspector mode (users can also toggle inline when `allowModeToggle` is true). */
  mode?: RenderMode;
  allowModeToggle?: boolean;
  /** When true and priceChanges exist, requires clicking "Yes, still want it" before unlocking checkout link. */
  requireChangeAck?: boolean;
  onAcknowledgeChange?: () => void;
  onBack?: () => void;
  locale?: string;
  className?: string;
}

/**
 * Checkout handoff card supporting Shopify cart permalinks and UCP checkout sessions.
 * Displays grounded line totals, prominent price/stock change alerts, optional change-ack gate,
 * and a Consumer vs Dev protocol payload inspector.
 */
export function CheckoutHandoff({
  checkout,
  priceChanges: overrideChanges,
  mode: initialMode = "consumer",
  allowModeToggle = true,
  requireChangeAck = false,
  onAcknowledgeChange,
  onBack,
  locale = "en-US",
  className = "",
}: CheckoutHandoffProps) {
  const [viewMode, setViewMode] = useState<RenderMode>(initialMode);
  const [acknowledged, setAcknowledged] = useState(false);

  const changes = overrideChanges ?? checkout.priceChanges ?? [];
  const blockedByChange = requireChangeAck && changes.length > 0 && !acknowledged;

  const protocolLabel =
    checkout.protocol === "shopify_permalink"
      ? "Shopify Cart Permalink"
      : checkout.protocol === "ucp"
        ? "UCP Checkout Session"
        : checkout.protocol === "stripe"
          ? "Stripe Checkout"
          : "Merchant Checkout";

  const devPayload = checkout.rawPayload ?? {
    protocol: checkout.protocol ?? "ucp",
    checkout_id: checkout.id,
    merchant: checkout.merchantName,
    verified: checkout.verified ?? true,
    continue_url: checkout.continueUrl,
    lines: checkout.lines,
    total: checkout.total,
    price_changes: changes,
  };

  return (
    <section className={`tu-card tu-txn ${className}`} aria-label="Checkout handoff">
      <div className="tu-txn-head">
        <div>
          <h3 className="tu-name tu-name-sm">
            {checkout.merchantName
              ? `Ready to pay · ${checkout.merchantName}`
              : "Ready to pay"}
          </h3>
          <span className="tu-meta">{protocolLabel}</span>
        </div>
        {allowModeToggle && (
          <div className="tu-mode-switch" role="group" aria-label="View mode">
            <button
              type="button"
              className={viewMode === "consumer" ? "tu-mode-on" : ""}
              aria-pressed={viewMode === "consumer"}
              onClick={() => setViewMode("consumer")}
            >
              Consumer
            </button>
            <button
              type="button"
              className={viewMode === "dev" ? "tu-mode-on" : ""}
              aria-pressed={viewMode === "dev"}
              onClick={() => setViewMode("dev")}
            >
              Dev
            </button>
          </div>
        )}
      </div>

      {viewMode === "dev" ? (
        <div className="tu-dev-panel">
          <div className="tu-dev-meta">
            <span className="tu-pill">{protocolLabel}</span>
            <code className="tu-code-url">{checkout.continueUrl}</code>
          </div>
          <pre className="tu-dev-pre">
            <code>{JSON.stringify(devPayload, null, 2)}</code>
          </pre>
        </div>
      ) : (
        <>
          <CheckoutLines lines={checkout.lines} locale={locale} />

          <div className="tu-total">
            <span>Total</span>
            <span className="tu-price tu-price-lg tu-num">
              {money(checkout.total, locale)}
            </span>
          </div>

          {changes.length > 0 && (
            <div className="tu-change-alert" role="status">
              {changes.map((c) => (
                <p key={`${c.productId}-${c.field ?? "price"}`}>
                  <strong>
                    {c.field === "stock"
                      ? "Stock changed"
                      : c.field === "variant"
                        ? "Variant updated"
                        : "Price changed since you looked"}
                    :
                  </strong>{" "}
                  {c.was !== undefined && (
                    <>
                      <s className="tu-num">{formatAlertVal(c.was, locale)}</s>{" "}
                      <span aria-hidden="true">→</span>{" "}
                    </>
                  )}
                  <b className="tu-num">{formatAlertVal(c.now, locale)}</b>
                  {c.note ? ` · ${c.note}` : ""}
                </p>
              ))}
              {blockedByChange && (
                <button
                  type="button"
                  className="tu-btn tu-btn-primary"
                  onClick={() => {
                    setAcknowledged(true);
                    onAcknowledgeChange?.();
                  }}
                >
                  Yes, still want it
                </button>
              )}
            </div>
          )}

          {checkout.checkNote && (
            <p className="tu-note tu-note-warn">{checkout.checkNote}</p>
          )}
        </>
      )}

      <div className="tu-bar-actions">
        {!blockedByChange && (
          <a
            className="tu-btn tu-btn-primary"
            href={checkout.continueUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {checkout.merchantName
              ? `Pay on ${checkout.merchantName}`
              : "Pay on store checkout"}
          </a>
        )}
        {onBack && (
          <button type="button" className="tu-btn tu-btn-ghost" onClick={onBack}>
            Back to options
          </button>
        )}
      </div>

      <p className="tu-fine">
        Payment happens on the merchant’s secure checkout. Tote never sees your card.
      </p>
    </section>
  );
}

export interface OrderReceiptProps {
  receipt: OrderReceiptData;
  locale?: string;
  className?: string;
}

/** Deterministic order receipt card rendered straight from merchant invoice data. */
export function OrderReceipt({
  receipt,
  locale = "en-US",
  className = "",
}: OrderReceiptProps) {
  const issuedDate = new Date(receipt.issuedAt).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const status = receipt.status ?? "paid";

  return (
    <section className={`tu-card tu-txn ${className}`} aria-label="Order receipt">
      <div className="tu-txn-head">
        <h3 className="tu-name tu-name-sm">{receipt.merchantName}</h3>
        <span
          className={`tu-pill ${status === "paid" ? "tu-pill-good" : "tu-pill-warn"}`}
        >
          {status === "paid" ? "Paid" : status === "refunded" ? "Refunded" : "Pending"}
        </span>
      </div>
      <p className="tu-meta">
        Receipt {receipt.number} · {issuedDate}
      </p>
      <CheckoutLines lines={receipt.lines} locale={locale} />
      <div className="tu-total">
        <span>Total</span>
        <span className="tu-price tu-price-lg tu-num">
          {money(receipt.total, locale)}
        </span>
      </div>
      {receipt.receiptUrl && (
        <div className="tu-bar-actions">
          <a
            className="tu-btn tu-btn-secondary"
            href={receipt.receiptUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Download receipt
          </a>
        </div>
      )}
    </section>
  );
}
