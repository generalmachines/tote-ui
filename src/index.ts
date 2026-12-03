// Brand Theme System
export {
  BRAND_PRESETS,
  bestForegroundOn,
  brandCssVariables,
  brandStyleProps,
  contrastRatio,
  generateBrandCss,
  getBrandPreset,
  hexToRgb,
  mixHex,
  normalizeHex,
  relativeLuminance,
  resolveBrandTheme,
  type BrandPresetKey,
  type BrandStylePropsResult,
  type BrandTheme,
  type ThemeDensity,
  type ThemeMode,
} from "./theme/brand.js";

// Grounded Commerce Types
export type {
  AttrValue,
  BookingContact,
  BookingReceiptData,
  CheckoutLineInput,
  CheckoutLineItem,
  CheckoutSessionData,
  CommerceActions,
  CommerceFacts,
  CommerceProduct,
  DealInfo,
  DealVerdict,
  Money,
  OfferingAvailability,
  OrderReceiptData,
  PolicyData,
  PolicyFact,
  PriceChangeAlert,
  ProductReviewSummary,
  ProductVariant,
  RenderMode,
  SeatCell,
  SeatHoldData,
  SeatMapData,
  SeatRow,
  SeatTier,
  SizeChartData,
  SizeChartRow,
  SourceCitation,
  SpecRowConfig,
  TimeSlotDay,
  TimeSlotItem,
  TimeSlotsData,
  TransactionMode,
} from "./types/commerce.js";

// Context
export {
  CommerceProvider,
  useCommerce,
  type CommerceContextValue,
  type CommerceProviderProps,
} from "./context/commerce-context.js";

// Formatting & Value Utilities
export {
  clockTime,
  compactCount,
  dayLabel,
  findMoneyMentions,
  fromPrice,
  minorDigits,
  money,
  priceRangeText,
} from "./lib/format.js";

export {
  autoShow,
  autoSpecRows,
  bestIndex,
  colorOf,
  labelOf,
  normalizeKey,
  productValueOf,
  readAttr,
  resolveSpecRows,
  type Reading,
  type ResolvedSpecRow,
  type SpecShow,
} from "./lib/values.js";

// Unified Fact-Grounded Commerce Components
export {
  DevFactsDrawer,
  FactChip,
  MissingFact,
  PriceDisplay,
  ProductPhoto,
  SourceCitationLink,
  SpecValue,
  StarRating,
  VariantBuyBar,
} from "./components/primitives.js";

export { ProductPick, type ProductPickProps } from "./components/product-pick.js";
export {
  VisualCompareMatrix,
  type VisualCompareMatrixProps,
} from "./components/visual-compare-matrix.js";
export {
  DealGauge,
  DealVerdictBadge,
  VERDICT_COPY,
  dealBand,
  dealGaugeAria,
  type DealGaugeProps,
} from "./components/deal-gauge.js";
export { SpecSheet, type SpecSheetProps } from "./components/spec-sheet.js";
export { CatalogTable, type CatalogTableProps } from "./components/catalog-table.js";
export { GalleryGrid, type GalleryGridProps } from "./components/gallery-grid.js";
export { SizeAdvisor, type SizeAdvisorProps } from "./components/size-advisor.js";
export {
  PolicyCitation,
  type PolicyCitationProps,
} from "./components/policy-citation.js";
export {
  SeatHoldCard,
  SeatMap,
  seatLines,
  seatNames,
  type SeatHoldCardProps,
  type SeatMapProps,
} from "./components/seat-map.js";
export {
  BookingReceipt,
  TimeSlots,
  type TimeSlotsProps,
} from "./components/time-slots.js";
export {
  CheckoutConfirm,
  CheckoutHandoff,
  OrderReceipt,
  type CheckoutConfirmProps,
  type CheckoutHandoffProps,
  type OrderReceiptProps,
} from "./components/checkout.js";
export {
  FollowUpChips,
  type FollowUpChipsProps,
} from "./components/follow-up-chips.js";

// OpenUI Lang Integration
export {
  ToteOpenUIRenderer,
  createToteOpenUILibrary,
  generateOpenUIPrompt,
  generateOpenUISpec,
  splitOpenUIReply,
  toteOpenUILibrary,
  validateOpenUIProgram,
  type ProgramValidationResult,
  type ToteOpenUILibrary,
  type ToteOpenUIRendererProps,
} from "./openui/index.js";
