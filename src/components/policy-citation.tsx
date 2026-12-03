import type { PolicyData } from "../types/commerce.js";
import { SourceCitationLink } from "./primitives.js";

export interface PolicyCitationProps {
  policy: PolicyData;
  className?: string;
}

/**
 * Grounded store policy card (returns, shipping, exchanges, warranty) with condition pills,
 * verbatim store quotes (including multilingual quotes), explicit unknown-fact disclosures,
 * and clickable verified source URL citations.
 */
export function PolicyCitation({ policy, className = "" }: PolicyCitationProps) {
  return (
    <section className={`tu-card tu-policy-card ${className}`} aria-label={policy.title}>
      <header className="tu-card-head">
        <h3 className="tu-name tu-name-sm">{policy.title}</h3>
      </header>

      {policy.facts.length > 0 && (
        <ul className="tu-policy-list">
          {policy.facts.map((fact) => (
            <li key={fact.key} className="tu-policy-item">
              <div className="tu-policy-head">
                <span className="tu-policy-label">{fact.label}</span>
                {fact.condition && (
                  <span className="tu-pill tu-pill-warn">
                    {fact.condition.charAt(0).toUpperCase() + fact.condition.slice(1)}
                  </span>
                )}
              </div>
              <p className="tu-policy-text">{fact.text}</p>
              {fact.gloss && <p className="tu-meta">{fact.gloss}</p>}
              {fact.quote && (
                <blockquote className="tu-policy-quote" lang={fact.quote.lang}>
                  <span className="tu-policy-quote-tag">
                    {fact.quote.lang === "th"
                      ? "As published, in Thai"
                      : "As published by store"}
                  </span>
                  <span>{fact.quote.text}</span>
                </blockquote>
              )}
              <SourceCitationLink citation={fact.citation} />
            </li>
          ))}
        </ul>
      )}

      {policy.unknown && policy.unknown.length > 0 && (
        <p className="tu-note tu-note-info">
          Not stated by the store: {policy.unknown.join("; ")}.
        </p>
      )}

      {policy.facts.length === 0 && policy.contact && (
        <p className="tu-meta">
          Contact store:{" "}
          {[policy.contact.email, policy.contact.phone].filter(Boolean).join(" · ")}
        </p>
      )}

      {policy.footer && <div className="tu-card-foot">{policy.footer}</div>}
    </section>
  );
}
