import { Renderer } from "@openuidev/react-lang";
import { CommerceProvider } from "../context/commerce-context.js";
import {
  brandStyleProps,
  type BrandPresetKey,
  type BrandTheme,
} from "../theme/brand.js";
import type {
  CommerceActions,
  CommerceFacts,
  RenderMode,
} from "../types/commerce.js";
import { toteOpenUILibrary, type ToteOpenUILibrary } from "./library.js";
import { splitOpenUIReply } from "./program.js";

export interface ToteOpenUIRendererProps {
  /** Raw OpenUI Lang program (e.g. `root = Answer([pick])\n...`). */
  program?: string;
  /** Full assistant reply text containing optional prose and a fenced ```openui-lang``` block. */
  text?: string;
  /** Verified merchant facts map — the sole source of prices, variants, seats, slots, and specs. */
  facts: CommerceFacts;
  /** Callbacks triggered by user clicks (buy, say, watch, hold seats, book slot). */
  actions?: CommerceActions;
  /** Preset key ("tote" | "gqsize" | "northfield" | "monsoon" | "volt" | "machine-commerce") or custom BrandTheme. */
  theme?: BrandPresetKey | Partial<BrandTheme> | null;
  /** "consumer" for clean shopper UI, "dev" to expose grounded fact & OpenUI Lang inspectors. */
  mode?: RenderMode;
  /** Disable interactive buttons (e.g. while an agent turn is in progress). */
  disabled?: boolean;
  /** True while the OpenUI Lang program is still streaming token-by-token. */
  streaming?: boolean;
  /** Locale for currency & date formatting (default "en-US"). */
  locale?: string;
  /** Custom library instance created by `createToteOpenUILibrary()`. */
  library?: ToteOpenUILibrary;
  className?: string;
}

/**
 * Brand-themed, fact-grounded OpenUI Lang commerce renderer.
 *
 * Accepts either a raw `program` or a mixed prose+program `text` reply, applies the selected
 * `BrandTheme` CSS tokens, and hydrates every component from `facts` with zero hallucinated prices.
 */
export function ToteOpenUIRenderer({
  program: directProgram,
  text,
  facts,
  actions = {},
  theme = "tote",
  mode = "consumer",
  disabled = false,
  streaming = false,
  locale = "en-US",
  library = toteOpenUILibrary,
  className,
}: ToteOpenUIRendererProps) {
  const split = text ? splitOpenUIReply(text) : { prose: "", program: null };
  const resolvedProgram = directProgram?.trim() || split.program;
  const brandProps = brandStyleProps(theme, className);

  return (
    <div {...brandProps}>
      <div className="tu-reply">
        {split.prose && <p className="tu-prose">{split.prose}</p>}
        {resolvedProgram && (
          <CommerceProvider
            facts={facts}
            actions={actions}
            disabled={disabled || streaming}
            mode={mode}
            locale={locale}
          >
            <Renderer
              response={resolvedProgram}
              library={library}
              isStreaming={streaming}
            />
          </CommerceProvider>
        )}
        {mode === "dev" && resolvedProgram && (
          <details className="tu-dev-drawer">
            <summary className="tu-dev-toggle">
              <span className="tu-dev-dot" aria-hidden="true" />
              <span>OpenUI Lang Program</span>
              <span className="tu-dev-chev">Toggle source</span>
            </summary>
            <pre className="tu-dev-pre">
              <code>{resolvedProgram}</code>
            </pre>
          </details>
        )}
      </div>
    </div>
  );
}
