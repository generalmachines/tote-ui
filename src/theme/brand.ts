import type { CSSProperties } from "react";

/**
 * Full brand-changeable token system for `@machinecommerce/tote-ui`.
 *
 * Supply a preset name or a custom `BrandTheme`, and every component automatically
 * adapts its accent, WCAG AA button contrast, surfaces, borders, corner radius,
 * typography, density, and light/dark mode.
 */

export type ThemeDensity = "comfortable" | "compact";
export type ThemeMode = "light" | "dark";

export interface BrandTheme {
  /** Human-readable brand or preset name. */
  name: string;
  /** Primary brand accent hex color (buttons, active selection, links, focus). */
  accent: string;
  /** Page / stage background hex color. */
  surface: string;
  /** Elevated card background hex color. */
  card: string;
  /** Primary foreground text hex color. */
  ink: string;
  /** Secondary / muted text hex color. */
  muted: string;
  /** Optional border hex color (automatically derived from ink/card if omitted). */
  border?: string;
  /** Card corner radius in pixels (e.g. 18, 12, 4). */
  radius: number;
  /** Display / heading font stack. */
  headingFont: string;
  /** Body / UI font stack. */
  bodyFont: string;
  /** Layout density preset. */
  density: ThemeDensity;
  /** Color scheme mode. */
  mode: ThemeMode;
}

export type BrandPresetKey =
  | "tote"
  | "gqsize"
  | "northfield"
  | "monsoon"
  | "volt"
  | "machine-commerce";

export const BRAND_PRESETS: Record<BrandPresetKey, BrandTheme> = {
  tote: {
    name: "Tote Default",
    accent: "#1A66D6",
    surface: "#F3F6FA",
    card: "#FFFFFF",
    ink: "#0A1B33",
    muted: "#4D5B6E",
    border: "#DFE5EC",
    radius: 18,
    headingFont: '"Fraunces", "Iowan Old Style", Georgia, serif',
    bodyFont: '"Figtree", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    density: "comfortable",
    mode: "light",
  },
  gqsize: {
    name: "GQSize Bangkok",
    accent: "#0F2744",
    surface: "#F6F5F2",
    card: "#FFFFFF",
    ink: "#111827",
    muted: "#525B6B",
    border: "#E3E1DB",
    radius: 12,
    headingFont: '"Cormorant Garamond", "Iowan Old Style", Georgia, serif',
    bodyFont: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
    density: "comfortable",
    mode: "light",
  },
  northfield: {
    name: "Northfield Outdoor",
    accent: "#1F5F4A",
    surface: "#F4F6F3",
    card: "#FFFFFF",
    ink: "#13221C",
    muted: "#4A5D54",
    border: "#D8E0DA",
    radius: 14,
    headingFont: '"Fraunces", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
    density: "comfortable",
    mode: "light",
  },
  monsoon: {
    name: "Monsoon Roasters",
    accent: "#8A2C1D",
    surface: "#FAF6F1",
    card: "#FFFDF9",
    ink: "#231712",
    muted: "#6B5347",
    border: "#E8DDD3",
    radius: 10,
    headingFont: '"Playfair Display", Georgia, serif',
    bodyFont: '"DM Sans", system-ui, -apple-system, sans-serif',
    density: "comfortable",
    mode: "light",
  },
  volt: {
    name: "Volt Mobile",
    accent: "#2563EB",
    surface: "#0F1117",
    card: "#181B24",
    ink: "#F5F7FA",
    muted: "#9CA3AF",
    border: "#2A303E",
    radius: 14,
    headingFont: '"Space Grotesk", system-ui, sans-serif',
    bodyFont: '"Inter", system-ui, -apple-system, sans-serif',
    density: "compact",
    mode: "dark",
  },
  "machine-commerce": {
    name: "Machine Commerce",
    accent: "#d23a2c",
    surface: "#f4f1e6",
    card: "#faf8f1",
    ink: "#181614",
    muted: "#5e584e",
    border: "#dbd4c3",
    radius: 4,
    headingFont: '"Newsreader", "Iowan Old Style", Georgia, serif',
    bodyFont: '"IBM Plex Sans", system-ui, -apple-system, sans-serif',
    density: "compact",
    mode: "light",
  },
};

const HEX_RE = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;

export function normalizeHex(hex: string, fallback = "#1A66D6"): string {
  const match = HEX_RE.exec(hex.trim());
  if (!match) return fallback;
  const raw = match[1]!;
  const expanded = raw.length === 3 ? [...raw].map((c) => c + c).join("") : raw;
  return `#${expanded.toLowerCase()}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const norm = normalizeHex(hex);
  return [
    parseInt(norm.slice(1, 3), 16),
    parseInt(norm.slice(3, 5), 16),
    parseInt(norm.slice(5, 7), 16),
  ];
}

export function mixHex(hexA: string, hexB: string, weightA: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightA));
  const toHex = (n: number) =>
    Math.round(n)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r1 * w + r2 * (1 - w))}${toHex(g1 * w + g2 * (1 - w))}${toHex(b1 * w + b2 * (1 - w))}`;
}

/** WCAG 2.1 relative luminance (0.0 for black, 1.0 for white). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const v = channel / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.1 contrast ratio between two hex colors (1.0 to 21.0). */
export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Automatic WCAG AA foreground contrast calculation.
 * Returns `#ffffff` when white achieves >= 4.5:1 contrast on `bgHex` (or higher contrast
 * than dark ink), otherwise returns a deep high-contrast ink `#0a1b33`.
 */
export function bestForegroundOn(bgHex: string, lightInk = "#ffffff", darkInk = "#0a1b33"): string {
  const whiteContrast = contrastRatio(lightInk, bgHex);
  if (whiteContrast >= 4.5) return lightInk;
  const darkContrast = contrastRatio(darkInk, bgHex);
  return whiteContrast >= darkContrast ? lightInk : darkInk;
}

/** Look up one of the 6 built-in presets by key. */
export function getBrandPreset(key: BrandPresetKey): BrandTheme {
  return { ...BRAND_PRESETS[key] };
}

/** Resolve a preset key, partial theme, or full BrandTheme into a complete BrandTheme. */
export function resolveBrandTheme(
  theme?: BrandPresetKey | Partial<BrandTheme> | null,
): BrandTheme {
  if (!theme) return { ...BRAND_PRESETS.tote };
  if (typeof theme === "string") {
    return { ...(BRAND_PRESETS[theme] ?? BRAND_PRESETS.tote) };
  }
  const base = theme.mode === "dark" ? BRAND_PRESETS.volt : BRAND_PRESETS.tote;
  return {
    ...base,
    ...theme,
    accent: normalizeHex(theme.accent ?? base.accent, base.accent),
    surface: normalizeHex(theme.surface ?? base.surface, base.surface),
    card: normalizeHex(theme.card ?? base.card, base.card),
    ink: normalizeHex(theme.ink ?? base.ink, base.ink),
    muted: normalizeHex(theme.muted ?? base.muted, base.muted),
  };
}

/** Compute the full map of CSS custom properties for a BrandTheme. */
export function brandCssVariables(
  theme?: BrandPresetKey | Partial<BrandTheme> | null,
): Record<string, string> {
  const resolved = resolveBrandTheme(theme);
  const accent = normalizeHex(resolved.accent);
  const surface = normalizeHex(resolved.surface);
  const card = normalizeHex(resolved.card);
  const ink = normalizeHex(resolved.ink);
  const muted = normalizeHex(resolved.muted);
  const border = resolved.border
    ? normalizeHex(resolved.border)
    : mixHex(ink, card, resolved.mode === "dark" ? 0.16 : 0.13);
  const hairline = mixHex(ink, card, resolved.mode === "dark" ? 0.1 : 0.08);
  const accentInk = bestForegroundOn(accent);
  const accentSoft = mixHex(accent, card, resolved.mode === "dark" ? 0.18 : 0.09);
  const accentBorder = mixHex(accent, card, resolved.mode === "dark" ? 0.42 : 0.32);
  const pad = resolved.density === "compact" ? "14px" : "18px";
  const gap = resolved.density === "compact" ? "10px" : "14px";

  return {
    "--tote-accent": accent,
    "--tote-accent-ink": accentInk,
    "--tote-accent-soft": accentSoft,
    "--tote-accent-border": accentBorder,
    "--tote-surface": surface,
    "--tote-card": card,
    "--tote-ink": ink,
    "--tote-muted": muted,
    "--tote-border": border,
    "--tote-hairline": hairline,
    "--tote-radius": `${Math.max(0, resolved.radius)}px`,
    "--tote-font-heading": resolved.headingFont,
    "--tote-font-body": resolved.bodyFont,
    "--tote-pad": pad,
    "--tote-gap": gap,
  };
}

export interface BrandStylePropsResult {
  "data-tote-brand": string;
  "data-tote-mode": ThemeMode;
  "data-tote-density": ThemeDensity;
  className: string;
  style: CSSProperties;
}

/**
 * Generate container props (`data-tote-brand`, `data-tote-mode`, `data-tote-density`,
 * `className`, and inline CSS variables) for any `@machinecommerce/tote-ui` root wrapper.
 */
export function brandStyleProps(
  theme?: BrandPresetKey | Partial<BrandTheme> | null,
  extraClassName?: string,
): BrandStylePropsResult {
  const resolved = resolveBrandTheme(theme);
  const vars = brandCssVariables(resolved);
  const slug = resolved.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return {
    "data-tote-brand": slug || "custom",
    "data-tote-mode": resolved.mode,
    "data-tote-density": resolved.density,
    className: extraClassName ? `tote-ui ${extraClassName}` : "tote-ui",
    style: {
      colorScheme: resolved.mode,
      ...(vars as CSSProperties),
    },
  };
}

/**
 * Produce copy-pasteable CSS defining all `--tote-*` custom properties for a BrandTheme.
 */
export function generateBrandCss(
  theme?: BrandPresetKey | Partial<BrandTheme> | null,
  selector = ":root, [data-tote-brand]",
): string {
  const resolved = resolveBrandTheme(theme);
  const vars = brandCssVariables(resolved);
  const lines = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`);
  return [
    `/* @machinecommerce/tote-ui theme: ${resolved.name} (${resolved.mode}, ${resolved.density}) */`,
    `${selector} {`,
    `  color-scheme: ${resolved.mode};`,
    ...lines,
    `}`,
  ].join("\n");
}
