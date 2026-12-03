import { useState } from "react";
import type { SizeChartData } from "../types/commerce.js";
import { SourceCitationLink } from "./primitives.js";

export interface SizeAdvisorProps {
  chart: SizeChartData;
  /** Called when a user clicks a quick measurement chip (e.g. '16" collar'). */
  onAsk?: (prompt: string) => void;
  disabled?: boolean;
  className?: string;
}

function defaultQuickMeasurements(chartName: string): Array<{ label: string; prompt: string }> {
  const isBottoms = /pant|waist|trouser|bottom|short/i.test(chartName);
  if (isBottoms) {
    return [
      { label: '30" waist', prompt: "What pants size fits a 30 inch waist?" },
      { label: '32" waist', prompt: "What pants size fits a 32 inch waist?" },
      { label: '34" waist', prompt: "What pants size fits a 34 inch waist?" },
      { label: '36" waist', prompt: "What pants size fits a 36 inch waist?" },
    ];
  }
  return [
    { label: '15" collar', prompt: "What shirt size fits a 15 inch neck?" },
    { label: '16" collar', prompt: "What shirt size fits a 16 inch neck?" },
    { label: '17" collar', prompt: "What shirt size fits a 17 inch neck?" },
    { label: '40" chest', prompt: "What shirt size fits a 40 inch chest?" },
  ];
}

/**
 * Interactive size chart & measurement advisor unified from Tote Storefront.
 * Highlights the recommended column, lets users tap columns or quick measurement chips,
 * and cites the exact store sizing page.
 */
export function SizeAdvisor({
  chart,
  onAsk,
  disabled = false,
  className = "",
}: SizeAdvisorProps) {
  const [selectedCol, setSelectedCol] = useState<number | null>(
    chart.highlightIndex ?? null,
  );
  const activeCol = selectedCol ?? chart.highlightIndex ?? null;
  const quick = chart.quickMeasurements ?? defaultQuickMeasurements(chart.name);

  return (
    <section className={`tu-card tu-size-card ${className}`} aria-label={chart.title}>
      <header className="tu-card-head">
        <h3 className="tu-name tu-name-sm">{chart.title}</h3>
        {chart.recommendation && (
          <span className="tu-tag">
            Recommended: {chart.recommendation.size}
            {chart.recommendation.generic ? ` (${chart.recommendation.generic})` : ""}
          </span>
        )}
      </header>

      {chart.recommendation?.why && (
        <p className="tu-reason">{chart.recommendation.why}</p>
      )}

      <div className="tu-table-wrap" tabIndex={0}>
        <table className="tu-size-table">
          <caption className="tu-sr-only">{chart.name}</caption>
          <tbody>
            {chart.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {row.values.map((val, colIdx) => {
                  const isHit = activeCol === colIdx;
                  return (
                    <td
                      key={colIdx}
                      className={isHit ? "tu-size-hit" : undefined}
                      aria-current={isHit ? "true" : undefined}
                      onClick={() => setSelectedCol(colIdx)}
                    >
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {quick.length > 0 && onAsk && (
        <div className="tu-quick-row">
          <span className="tu-meta">Try another measurement:</span>
          <div className="tu-chips">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                className="tu-chip tu-chip-sm"
                disabled={disabled}
                onClick={() => onAsk(q.prompt)}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {chart.fallback && <p className="tu-note tu-note-info">{chart.fallback}</p>}

      {chart.handoff && (
        <div className="tu-handoff-strip">
          <div>
            <strong>{chart.handoff.label}</strong>
            <span className="tu-meta"> · {chart.handoff.variant}</span>
          </div>
          {chart.handoff.preview ? (
            <code className="tu-code-url">{chart.handoff.url}</code>
          ) : (
            <a
              className="tu-btn tu-btn-primary"
              href={chart.handoff.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Add recommended size
            </a>
          )}
          {chart.handoff.note && <span className="tu-meta">{chart.handoff.note}</span>}
        </div>
      )}

      <SourceCitationLink citation={chart.citation} />
      {chart.footer && <div className="tu-card-foot">{chart.footer}</div>}
    </section>
  );
}
