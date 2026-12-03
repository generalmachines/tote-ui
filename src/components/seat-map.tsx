import { useEffect, useMemo, useState } from "react";
import { money } from "../lib/format.js";
import type {
  CheckoutLineInput,
  SeatHoldData,
  SeatMapData,
} from "../types/commerce.js";

/** Convert selected seat IDs into checkout lines grouped by price tier. */
export function seatLines(map: SeatMapData, seatIds: readonly string[]): CheckoutLineInput[] {
  const byTier = new Map<string, number>();
  for (const seat of map.rows.flatMap((r) => r.seats)) {
    if (seatIds.includes(seat.id)) {
      byTier.set(seat.tierId, (byTier.get(seat.tierId) ?? 0) + 1);
    }
  }
  return [...byTier].flatMap(([tierId, quantity]) => {
    const tier = map.tiers.find((t) => t.id === tierId);
    return tier?.variantId
      ? [{ productId: map.productId, variantId: tier.variantId, quantity }]
      : [];
  });
}

/** Human-readable seat names ("A1", "B4") from a seat map. */
export function seatNames(map: SeatMapData, seatIds: readonly string[]): string[] {
  return map.rows.flatMap((r) =>
    r.seats.filter((s) => seatIds.includes(s.id)).map((s) => `${r.label}${s.label}`),
  );
}

export interface SeatMapProps {
  map: SeatMapData;
  /** Active seat holds (marks seats already held for this shopper). */
  holds?: SeatHoldData[];
  title?: string;
  onHold?: (input: { productId: string; seatIds: string[] }) => void;
  disabled?: boolean;
  locale?: string;
  className?: string;
}

/**
 * Interactive venue / cinema / coach seat selector grounded directly in merchant seat-map facts.
 * Enforces tier pricing, live availability, and max-per-order limits.
 */
export function SeatMap({
  map,
  holds = [],
  title,
  onHold,
  disabled = false,
  locale = "en-US",
  className = "",
}: SeatMapProps) {
  const [picked, setPicked] = useState<string[]>([]);

  const mine = useMemo(
    () =>
      new Set(
        holds
          .filter((h) => h.productId === map.productId && h.status === "held")
          .flatMap((h) => h.seatIds),
      ),
    [holds, map.productId],
  );

  const allSeats = map.rows.flatMap((r) => r.seats);
  const openCount = allSeats.filter((s) => s.status === "available").length;
  const tierOf = (id: string) => map.tiers.find((t) => t.id === id);
  const chosen = allSeats.filter((s) => picked.includes(s.id) && s.status === "available");
  const currency = map.tiers[0]?.price.currency ?? "USD";
  const totalAmount = chosen.reduce(
    (sum, s) => sum + (tierOf(s.tierId)?.price.amount ?? 0),
    0,
  );
  const atLimit = chosen.length >= map.maxPerOrder;

  const toggle = (id: string) =>
    setPicked((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : atLimit ? cur : [...cur, id],
    );

  return (
    <section className={`tu-card tu-seat-card ${className}`}>
      <header className="tu-seat-head">
        <h3 className="tu-name tu-name-sm">{title ?? map.title ?? "Choose your seats"}</h3>
        <span className="tu-meta">
          {openCount} of {allSeats.length} seats free
        </span>
      </header>

      <div className="tu-seat-wrap" tabIndex={0}>
        <div
          className="tu-seat-stage"
          style={{ ["--tu-seat-cols" as string]: map.columns }}
        >
          <div className="tu-front" aria-hidden="true">
            <span>{map.frontLabel ?? "Stage / Screen"}</span>
          </div>
          <div role="group" aria-label="Seats" className="tu-seat-rows">
            {map.rows.map((row) => (
              <div key={row.label} className="tu-seat-row">
                <span className="tu-seat-label" aria-hidden="true">
                  {row.label}
                </span>
                <div className="tu-seat-line">
                  {row.seats.map((seat) => {
                    const tier = tierOf(seat.tierId);
                    const state = mine.has(seat.id)
                      ? "mine"
                      : seat.status !== "available"
                        ? "taken"
                        : picked.includes(seat.id)
                          ? "on"
                          : "free";
                    return (
                      <button
                        key={seat.id}
                        type="button"
                        className={`tu-seat tu-seat-${state}`}
                        data-tier={map.tiers.findIndex((t) => t.id === seat.tierId)}
                        style={{ gridColumn: seat.col + 1 }}
                        aria-pressed={state === "on"}
                        aria-label={`Row ${row.label} seat ${seat.label}, ${tier?.label ?? ""}${tier ? `, ${money(tier.price, locale)}` : ""}${state === "taken" ? ", taken" : state === "mine" ? ", held for you" : ""}`}
                        disabled={
                          disabled ||
                          state === "taken" ||
                          state === "mine" ||
                          (atLimit && state === "free")
                        }
                        onClick={() => toggle(seat.id)}
                      >
                        {seat.label}
                      </button>
                    );
                  })}
                </div>
                <span className="tu-seat-label" aria-hidden="true">
                  {row.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ul className="tu-legend">
        {map.tiers.map((t, i) => (
          <li key={t.id}>
            <span className="tu-seat tu-seat-free tu-seat-key" data-tier={i} aria-hidden="true" />
            <span>{t.label}</span>
            <span className="tu-num">{money(t.price, locale)}</span>
          </li>
        ))}
        <li>
          <span className="tu-seat tu-seat-taken tu-seat-key" aria-hidden="true" />
          <span>Taken</span>
        </li>
      </ul>

      <footer className="tu-seat-foot">
        <div className="tu-seat-sum" aria-live="polite">
          {chosen.length === 0 ? (
            <span className="tu-meta">
              Tap seats to select (up to {map.maxPerOrder}).
            </span>
          ) : (
            <>
              <span className="tu-seat-picked">
                {seatNames(
                  map,
                  chosen.map((s) => s.id),
                ).join(", ")}
              </span>
              <span className="tu-price tu-price-md tu-num">
                {money({ amount: totalAmount, currency }, locale)}
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          className="tu-btn tu-btn-primary"
          disabled={disabled || chosen.length === 0 || !onHold}
          onClick={() => {
            onHold?.({
              productId: map.productId,
              seatIds: chosen.map((s) => s.id),
            });
            setPicked([]);
          }}
        >
          {chosen.length > 1 ? `Hold ${chosen.length} seats` : "Hold seat"}
        </button>
      </footer>
    </section>
  );
}

function useCountdown(until: string): number {
  const [left, setLeft] = useState(() => Math.max(0, Date.parse(until) - Date.now()));
  useEffect(() => {
    const timer = setInterval(
      () => setLeft(Math.max(0, Date.parse(until) - Date.now())),
      1000,
    );
    return () => clearInterval(timer);
  }, [until]);
  return left;
}

export interface SeatHoldCardProps {
  hold: SeatHoldData;
  map?: SeatMapData;
  onPay?: (lines: CheckoutLineInput[]) => void;
  disabled?: boolean;
  className?: string;
}

/** Live hold timer card showing held seats, remaining countdown, and checkout handoff button. */
export function SeatHoldCard({
  hold,
  map,
  onPay,
  disabled = false,
  className = "",
}: SeatHoldCardProps) {
  const left = useCountdown(hold.expiresAt);
  const live = hold.status === "held" && left > 0;
  const names = map ? seatNames(map, hold.seatIds) : hold.seatIds;
  const lines = map ? seatLines(map, hold.seatIds) : [];
  const mm = Math.floor(left / 60_000);
  const ss = String(Math.floor((left % 60_000) / 1000)).padStart(2, "0");

  return (
    <section className={`tu-card tu-txn ${className}`}>
      <div className="tu-txn-head">
        <h3 className="tu-name tu-name-sm">
          {live ? "Seats held for you" : "This hold has ended"}
        </h3>
        {live && (
          <span
            className="tu-pill tu-pill-warn tu-num"
            role="timer"
            aria-label={`${mm} minutes ${ss} seconds left`}
          >
            {mm}:{ss} left
          </span>
        )}
      </div>
      <p className="tu-seat-picked">{names.join(", ")}</p>
      {live && onPay && lines.length > 0 && (
        <div className="tu-bar-actions">
          <button
            type="button"
            className="tu-btn tu-btn-primary"
            disabled={disabled}
            onClick={() => onPay(lines)}
          >
            Continue to payment
          </button>
        </div>
      )}
      <p className="tu-fine">
        {live
          ? "Seats are released automatically when the hold timer expires."
          : "Choose seats again to continue."}
      </p>
    </section>
  );
}
