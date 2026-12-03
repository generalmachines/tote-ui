import {
  createParser,
  isElementNode,
  type ElementNode,
  type ValidationError,
} from "@openuidev/lang-core";
import { findMoneyMentions } from "../lib/format.js";
import { normalizeKey } from "../lib/values.js";
import type { CommerceFacts, Money } from "../types/commerce.js";
import { toteOpenUILibrary, type ToteOpenUILibrary } from "./library.js";

/** Split an assistant reply into plain prose and its fenced openui-lang program. */
export function splitOpenUIReply(text: string): {
  prose: string;
  program: string | null;
} {
  const fence = /```(?:openui-lang|openui)?\s*\n([\s\S]*?)(?:```|$)/;
  const match = fence.exec(text);
  if (!match || !/\broot\s*=/.test(match[1]!)) {
    const trimmed = text.trim();
    if (/\broot\s*=\s*Answer\s*\(/.test(trimmed)) {
      return { prose: "", program: trimmed };
    }
    return { prose: trimmed, program: null };
  }
  const prose = (text.slice(0, match.index) + text.slice(match.index + match[0].length)).trim();
  return { prose, program: match[1]!.trim() };
}

export interface ProgramValidationResult {
  hasProgram: boolean;
  rendered: boolean;
  components: string[];
  errors: ValidationError[];
  /** Product, chart, or policy IDs referenced by the LLM that do not exist in `facts`. */
  unknownIds: string[];
  /** Currency literals written inside the OpenUI Lang program (should be empty!). */
  hallucinatedPrices: string[];
  /** Attribute keys requested that none of the referenced products actually carry. */
  unknownKeys: string[];
}

const defaultParser = createParser(toteOpenUILibrary.toJSONSchema(), "Answer");

/**
 * Verify an OpenUI Lang reply or program against `CommerceFacts` so zero hallucinated
 * prices, product IDs, or attribute keys reach the shopper.
 */
export function validateOpenUIProgram(
  textOrProgram: string,
  facts: CommerceFacts,
  options?: {
    currency?: string;
    allowedAmounts?: readonly Money[];
    library?: ToteOpenUILibrary;
  },
): ProgramValidationResult {
  const { program } = splitOpenUIReply(textOrProgram);
  if (!program) {
    return {
      hasProgram: false,
      rendered: false,
      components: [],
      errors: [],
      unknownIds: [],
      hallucinatedPrices: [],
      unknownKeys: [],
    };
  }

  const parser = options?.library
    ? createParser(options.library.toJSONSchema(), "Answer")
    : defaultParser;
  const parsed = parser.parse(program);

  const components: string[] = [];
  const productIds: string[] = [];
  const chartIds: string[] = [];
  const policyIds: string[] = [];
  const keys: string[] = [];

  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (!isElementNode(node)) return;
    const el = node as ElementNode;
    components.push(el.typeName);
    if (el.typeName === "Spec" && typeof el.props.key === "string") {
      keys.push(el.props.key);
    }
    for (const [k, v] of Object.entries(el.props)) {
      if (k === "productId" || k === "pickId") {
        if (typeof v === "string") productIds.push(v);
      } else if (k === "productIds" && Array.isArray(v)) {
        productIds.push(...v.filter((x): x is string => typeof x === "string"));
      } else if (k === "chartId" && typeof v === "string") {
        chartIds.push(v);
      } else if (k === "policyId" && typeof v === "string") {
        policyIds.push(v);
      } else if ((k === "rows" || k === "columns" || k === "highlights") && Array.isArray(v)) {
        keys.push(...v.filter((x): x is string => typeof x === "string"));
        walk(v);
      } else {
        walk(v);
      }
    }
  };
  walk(parsed.root);

  const knownAttrKeys = new Set([
    "price",
    "options",
    "sizes",
    "variants",
    "rating",
    "reviews",
    "stars",
    ...productIds.flatMap((id) =>
      Object.keys(facts.products[id]?.attributes ?? {}).map(normalizeKey),
    ),
  ]);

  const unknownIds = [
    ...productIds.filter((id) => !facts.products[id]),
    ...chartIds.filter((id) => !facts.sizes?.[id]),
    ...policyIds.filter((id) => !facts.policies?.[id]),
  ];

  const allowed = options?.allowedAmounts ?? [];
  const hallucinatedPrices = findMoneyMentions(program, options?.currency ?? "USD")
    .filter(
      (m) =>
        !allowed.some(
          (a) => a.currency === m.money.currency && a.amount === m.money.amount,
        ),
    )
    .map((m) => m.raw);

  return {
    hasProgram: true,
    rendered: parsed.root !== null && components.some((c) => c !== "Answer"),
    components,
    errors: parsed.meta.errors.filter((e) => e.severity !== "warning"),
    unknownIds: [...new Set(unknownIds)],
    unknownKeys: [...new Set(keys.filter((k) => !knownAttrKeys.has(normalizeKey(k))))],
    hallucinatedPrices,
  };
}
