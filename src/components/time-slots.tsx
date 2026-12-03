import { useState } from "react";
import { clockTime, dayLabel, money } from "../lib/format.js";
import type {
  BookingContact,
  BookingReceiptData,
  TimeSlotsData,
} from "../types/commerce.js";

export interface TimeSlotsProps {
  slots: TimeSlotsData;
  title?: string;
  initialParty?: number;
  initialDate?: string;
  onBook?: (input: {
    productId: string;
    slotId: string;
    locationId: string;
    party: number;
    date: string;
    time: string;
    contact: BookingContact;
  }) => void;
  disabled?: boolean;
  locale?: string;
  className?: string;
}

/**
 * Interactive restaurant / service / appointment time-slot picker grounded in live availability.
 * Includes party-size stepper, horizontal day tabs, available slot pills, deposit callout,
 * and email + consent booking confirmation form.
 */
export function TimeSlots({
  slots,
  title,
  initialParty,
  initialDate,
  onBook,
  disabled = false,
  locale = "en-US",
  className = "",
}: TimeSlotsProps) {
  const [party, setParty] = useState(
    initialParty && initialParty > 0 ? Math.round(initialParty) : 2,
  );
  const [chosenDay, setChosenDay] = useState<number | null>(null);
  const defaultDay = Math.max(
    0,
    slots.days.findIndex((d) => d.date === initialDate),
  );
  const dayIndex = Math.min(
    chosenDay ?? defaultDay,
    Math.max(0, slots.days.length - 1),
  );
  const [slotId, setSlotId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);

  const people = Math.min(Math.max(party, slots.party.min), slots.party.max);
  const currentDay = slots.days[dayIndex];
  const selectedSlot = currentDay?.slots.find((s) => s.id === slotId && s.remaining > 0);
  const valid =
    Boolean(selectedSlot) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    consent;

  return (
    <section className={`tu-card tu-slot-card ${className}`}>
      <header className="tu-seat-head">
        <h3 className="tu-name tu-name-sm">{title ?? slots.title ?? "Choose a time"}</h3>
        <span className="tu-meta">{slots.location.name}</span>
      </header>

      <div className="tu-party">
        <span className="tu-party-label" id={`tu-party-${slots.productId}`}>
          Guests
        </span>
        <div
          className="tu-stepper"
          role="group"
          aria-labelledby={`tu-party-${slots.productId}`}
        >
          <button
            type="button"
            aria-label="Fewer guests"
            disabled={disabled || people <= slots.party.min}
            onClick={() => setParty(people - 1)}
          >
            −
          </button>
          <output className="tu-num" aria-live="polite">
            {people}
          </output>
          <button
            type="button"
            aria-label="More guests"
            disabled={disabled || people >= slots.party.max}
            onClick={() => setParty(people + 1)}
          >
            +
          </button>
        </div>
      </div>

      <div className="tu-days" role="tablist" aria-label="Day">
        {slots.days.map((d, i) => {
          const lbl = dayLabel(d.date);
          const hasOpen = d.slots.some((s) => s.remaining > 0);
          return (
            <button
              key={d.date}
              type="button"
              role="tab"
              aria-selected={i === dayIndex}
              className="tu-day"
              disabled={disabled || !hasOpen}
              onClick={() => {
                setChosenDay(i);
                setSlotId(null);
              }}
            >
              <span className="tu-day-week">{lbl.week}</span>
              <span className="tu-day-num">{lbl.day}</span>
            </button>
          );
        })}
      </div>

      <div className="tu-times" role="radiogroup" aria-label="Time">
        {(currentDay?.slots ?? []).map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={s.id === slotId}
            className="tu-time tu-num"
            disabled={disabled || s.remaining === 0}
            onClick={() => setSlotId(s.id)}
          >
            <span>{clockTime(s.time)}</span>
            {s.label && <span className="tu-time-label">{s.label}</span>}
          </button>
        ))}
        {(currentDay?.slots.length ?? 0) === 0 && (
          <span className="tu-meta">Nothing available this day.</span>
        )}
      </div>

      {selectedSlot && currentDay && (
        <form
          className="tu-book-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || !onBook) return;
            onBook({
              productId: slots.productId,
              slotId: selectedSlot.id,
              locationId: slots.location.id,
              party: people,
              date: currentDay.date,
              time: selectedSlot.time,
              contact: {
                ...(name.trim() ? { name: name.trim() } : {}),
                email: email.trim(),
                consent: true,
              },
            });
          }}
        >
          {selectedSlot.deposit && (
            <p className="tu-note tu-note-info">
              A {money(selectedSlot.deposit, locale)} deposit holds this time.
            </p>
          )}
          <div className="tu-fields">
            <label className="tu-field">
              <span>Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </label>
            <label className="tu-field">
              <span>Email for the confirmation</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </label>
          </div>
          <label className="tu-consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              Share these details with {slots.location.name} for this booking.
            </span>
          </label>
          <button
            type="submit"
            className="tu-btn tu-btn-primary"
            disabled={disabled || !valid || !onBook}
          >
            Book for {people} · {dayLabel(currentDay.date).week}{" "}
            {clockTime(selectedSlot.time)}
          </button>
        </form>
      )}
    </section>
  );
}

/** Confirmed reservation receipt card grounded in merchant booking record. */
export function BookingReceipt({
  booking,
  className = "",
}: {
  booking: BookingReceiptData;
  className?: string;
}) {
  const formattedDay = booking.date
    ? new Date(`${booking.date}T12:00:00Z`).toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "UTC",
      })
    : null;
  const partyNum = Number(booking.party);
  const partyText =
    booking.party !== undefined
      ? `${booking.party} guest${partyNum === 1 ? "" : "s"}`
      : null;

  return (
    <section className={`tu-card tu-txn ${className}`}>
      <div className="tu-txn-head">
        <h3 className="tu-name tu-name-sm">{booking.title ?? "Your booking"}</h3>
        <span className="tu-pill tu-pill-good">
          {booking.status === "booked" ? "Confirmed" : booking.status}
        </span>
      </div>
      <p className="tu-book-line">
        {[
          formattedDay,
          booking.time ? clockTime(booking.time) : null,
          partyText,
          booking.locationName ?? null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p className="tu-fine">
        Reference {booking.id}. Confirmation sent to {booking.contact.email}.
      </p>
    </section>
  );
}
