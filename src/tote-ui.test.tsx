import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BRAND_PRESETS,
  BookingReceipt,
  CatalogTable,
  CheckoutConfirm,
  CheckoutHandoff,
  DealGauge,
  FollowUpChips,
  GalleryGrid,
  OrderReceipt,
  PolicyCitation,
  ProductPick,
  SeatHoldCard,
  SeatMap,
  SizeAdvisor,
  SpecSheet,
  TimeSlots,
  ToteOpenUIRenderer,
  VisualCompareMatrix,
  autoShow,
  bestForegroundOn,
  bestIndex,
  brandStyleProps,
  colorOf,
  contrastRatio,
  generateBrandCss,
  generateOpenUIPrompt,
  generateOpenUISpec,
  labelOf,
  money,
  readAttr,
  seatLines,
  splitOpenUIReply,
  validateOpenUIProgram,
  type BrandPresetKey,
  type CommerceActions,
  type CommerceFacts,
  type CommerceProduct,
  type PolicyData,
  type SeatMapData,
  type SizeChartData,
  type TimeSlotsData,
} from "./index.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

const aeroPhone: CommerceProduct = {
  id: "aero-5",
  title: "Aero 5",
  subtitle: "Matte titanium · All-day 5,200 mAh battery",
  brand: "Volt",
  store: "Volt Mobile",
  image: "https://example.com/aero-5.jpg",
  priceFrom: usd(49900),
  priceTo: usd(54900),
  variants: [
    { id: "aero-5-128", title: "Aero 5 · 128GB", price: usd(49900), available: true },
    { id: "aero-5-256", title: "Aero 5 · 256GB", price: usd(54900), available: true },
    { id: "aero-5-512", title: "Aero 5 · 512GB", price: usd(64900), available: false },
  ],
  attributes: {
    battery: "5200 mAh",
    weight: "198 g",
    rating: 4.6,
    "5g": true,
    colors: ["Black", "Sage"],
    main_camera: "50 MP",
  },
  reviews: {
    rating: 4.6,
    count: 1420,
    snippet: "Easily lasts two full days on a single charge.",
    author: "Verified buyer",
  },
  deal: {
    score: 86,
    verdict: "lowest",
    verdictNote: "Lowest in 90 days",
    usualPrice: usd(59900),
    lowest90d: usd(49900),
    highest90d: usd(62900),
    dropPct: 17,
    reason: "$100 below its 90-day usual price of $599.",
  },
};

const lumenPhone: CommerceProduct = {
  id: "lumen-x",
  title: "Lumen X",
  subtitle: "108 MP pro optics · Ultralight aluminum",
  brand: "Lumen",
  store: "Volt Mobile",
  priceFrom: usd(69900),
  priceTo: usd(69900),
  variants: [{ id: "lumen-x-256", title: "Lumen X · 256GB", price: usd(69900), available: true }],
  attributes: {
    battery: "4300 mAh",
    weight: "172 g",
    rating: 4.8,
    "5g": true,
    colors: ["Silver"],
    main_camera: "108 MP",
  },
  reviews: { rating: 4.8, count: 812 },
  deal: {
    score: 32,
    verdict: "fake_was",
    verdictNote: "Was price inflated",
    wasPrice: usd(89900),
    usualPrice: usd(69900),
    lowest90d: usd(64900),
    highest90d: usd(74900),
    reason: "Usually sells at $699; the $899 strikethrough isn't a real discount.",
  },
};

const picoPhone: CommerceProduct = {
  id: "pico-mini",
  title: "Pico Mini",
  priceFrom: usd(29900),
  priceTo: usd(29900),
  variants: [{ id: "pico-v", title: "Pico Mini", price: usd(29900), available: true }],
  attributes: {
    battery: "3900 mAh",
    weight: "141 g",
    rating: 4.1,
    "5g": false,
    colors: ["Blue"],
  },
};

const shirtSizeChart: SizeChartData = {
  id: "gqsize-shirts",
  title: "GQSize Bangkok · Classic Shirt Size Chart",
  name: "Classic Dress Shirt Sizing",
  rows: [
    { label: "Size", values: ["S", "M", "L", "XL"] },
    { label: "Collar", values: ['15"', '15.5"', '16"', '16.5"'] },
    { label: "Chest", values: ['38"', '40"', '42"', '44"'] },
  ],
  highlightIndex: 2,
  recommendation: {
    size: "L",
    generic: "EU 41",
    why: 'Matches your 16" collar with a comfortable tailored chest.',
  },
  citation: { label: "gqsize.com/size-guide", url: "https://gqsize.com/size-guide" },
};

const returnPolicy: PolicyData = {
  id: "gqsize-returns",
  title: "Returns & Exchanges",
  facts: [
    {
      key: "window",
      label: "Return window",
      text: "Free size exchanges within 14 days of delivery.",
      condition: "unworn with tags attached",
      quote: { lang: "th", text: "เปลี่ยนไซส์ฟรีภายใน 14 วัน" },
      citation: { label: "gqsize.com/returns", url: "https://gqsize.com/returns" },
    },
  ],
  unknown: ["international return shipping cost"],
};

const cinemaMap: SeatMapData = {
  id: "screen-2",
  productId: "night-train",
  title: "Night Train · Friday 8:00 PM",
  frontLabel: "Screen",
  columns: 4,
  maxPerOrder: 2,
  rows: [
    {
      label: "A",
      seats: [
        { id: "A1", label: "1", col: 0, tierId: "std", status: "available" },
        { id: "A2", label: "2", col: 1, tierId: "std", status: "sold" },
        { id: "A3", label: "3", col: 3, tierId: "std", status: "available" },
      ],
    },
    {
      label: "B",
      seats: [{ id: "B1", label: "1", col: 0, tierId: "prem", status: "available" }],
    },
  ],
  tiers: [
    { id: "std", label: "Standard", price: usd(1200), variantId: "nt-std" },
    { id: "prem", label: "Premium", price: usd(1800), variantId: "nt-prem" },
  ],
};

const bistroSlots: TimeSlotsData = {
  productId: "dinner",
  title: "Bistro Lune · Dinner Table",
  location: { id: "main", name: "Bistro Lune" },
  party: { min: 1, max: 6 },
  days: [
    {
      date: "2026-12-05",
      slots: [
        { id: "s1", time: "19:30", remaining: 2 },
        { id: "s2", time: "21:00", remaining: 0 },
      ],
    },
  ],
};

const facts: CommerceFacts = {
  products: {
    "aero-5": aeroPhone,
    "lumen-x": lumenPhone,
    "pico-mini": picoPhone,
  },
  seats: { "night-train": cinemaMap },
  slots: { dinner: bistroSlots },
  sizes: { "gqsize-shirts": shirtSizeChart },
  policies: { "gqsize-returns": returnPolicy },
};

afterEach(cleanup);

describe("BrandTheme token system", () => {
  it("provides all 6 built-in presets with WCAG AA foreground contrast", () => {
    const keys: BrandPresetKey[] = [
      "tote",
      "gqsize",
      "northfield",
      "monsoon",
      "volt",
      "machine-commerce",
    ];
    for (const key of keys) {
      const preset = BRAND_PRESETS[key];
      expect(preset.accent).toMatch(/^#[0-9a-f]{6}$/i);
      const fg = bestForegroundOn(preset.accent);
      expect(contrastRatio(fg, preset.accent)).toBeGreaterThanOrEqual(4.5);
    }
    expect(BRAND_PRESETS.gqsize.accent).toBe("#0F2744");
    expect(BRAND_PRESETS.northfield.accent).toBe("#1F5F4A");
    expect(BRAND_PRESETS.monsoon.accent).toBe("#8A2C1D");
    expect(BRAND_PRESETS.volt.mode).toBe("dark");
    expect(BRAND_PRESETS["machine-commerce"].accent).toBe("#d23a2c");
    expect(BRAND_PRESETS["machine-commerce"].surface).toBe("#f4f1e6");
  });

  it("calculates dark ink for light brand accents and generates copy-pasteable CSS", () => {
    expect(bestForegroundOn("#f2c53d")).toBe("#0a1b33");
    const props = brandStyleProps("northfield");
    expect(props["data-tote-brand"]).toBe("northfield-outdoor");
    expect((props.style as Record<string, string>)["--tote-accent"]).toBe("#1f5f4a");
    expect((props.style as Record<string, string>)["--tote-accent-ink"]).toBe("#ffffff");

    const css = generateBrandCss("machine-commerce");
    expect(css).toContain("--tote-accent: #d23a2c;");
    expect(css).toContain("--tote-surface: #f4f1e6;");
    expect(css).toContain("--tote-radius: 4px;");
  });
});

describe("Formatting and spec value inference", () => {
  it("formats currencies accurately by minor digits", () => {
    expect(money(usd(12900))).toBe("$129");
    expect(money(usd(8999))).toBe("$89.99");
    expect(money({ amount: 129000, currency: "THB" })).toBe("฿1,290");
    expect(money({ amount: 1500, currency: "JPY" })).toBe("¥1,500");
  });

  it("reads attribute strings, chooses visualizations, and finds winners", () => {
    expect(readAttr("5200 mAh")).toEqual({ text: "5200 mAh", number: 5200, unit: "mAh" });
    expect(readAttr(310, "weight_g")).toEqual({ text: "310 g", number: 310, unit: "g" });
    expect(labelOf("main_camera")).toBe("Main camera");
    expect(autoShow("battery", [readAttr("5200 mAh"), readAttr("4300 mAh")])).toBe("bar");
    expect(autoShow("rating", [readAttr(4.6), readAttr(4.8)])).toBe("stars");
    expect(autoShow("5g", [readAttr(true), readAttr(false)])).toBe("check");
    expect(autoShow("colors", [readAttr(["Black", "Sage"]), readAttr(["Silver"])])).toBe("swatch");
    expect(bestIndex([readAttr("5200 mAh"), readAttr("4300 mAh")], "high")).toBe(0);
    expect(bestIndex([readAttr("198 g"), readAttr("172 g")], "low")).toBe(1);
    expect(colorOf("Midnight Black")).toBe("#16181d");
  });
});

describe("Unified Commerce Components", () => {
  it("renders ProductPick with ratings, variant pills, Buy CTA, and Dev inspector", () => {
    const onBuy = vi.fn();
    render(
      <ProductPick
        product={aeroPhone}
        reason="Best battery life in this range."
        highlights={["battery", "main_camera"]}
        onBuy={onBuy}
        mode="dev"
      />,
    );
    expect(screen.getByRole("heading", { name: "Aero 5" })).toBeTruthy();
    expect(screen.getByText(/Easily lasts two full days/)).toBeTruthy();
    expect((screen.getByRole("radio", { name: "512GB" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "256GB" }));
    fireEvent.click(screen.getByRole("button", { name: "Buy Aero 5" }));
    expect(onBuy).toHaveBeenCalledWith({ productId: "aero-5", variantId: "aero-5-256", quantity: 1 });
    fireEvent.click(screen.getByRole("button", { name: /Facts · aero-5/ }));
    expect(screen.getByText(/"id": "aero-5"/)).toBeTruthy();
  });

  it("renders VisualCompareMatrix with ratings, deal verdicts, bars, swatches, and Buy CTAs", () => {
    const onBuy = vi.fn();
    render(
      <VisualCompareMatrix
        products={[aeroPhone, lumenPhone]}
        rows={[
          { key: "battery", label: "Battery", show: "bar", better: "high" },
          { key: "weight", label: "Weight", show: "bar", better: "low" },
          { key: "colors", label: "Colors", show: "swatch" },
        ]}
        pickId="aero-5"
        verdict="Aero 5 wins on battery; Lumen X has the sharper camera."
        onBuy={onBuy}
      />,
    );
    const table = screen.getByRole("table");
    expect(within(table).getByText("Best match")).toBeTruthy();
    expect(within(table).getByText("Lowest price")).toBeTruthy();
    expect(within(table).getByText("Fake sale")).toBeTruthy();
    expect(within(table).getByTitle("Sage")).toBeTruthy();
    expect(within(table).getAllByText("Best")).toHaveLength(2);
  });

  it("renders DealGauge with 90-day price range meter and verdict badge", () => {
    render(<DealGauge deal={aeroPhone.deal} currentPrice={aeroPhone.priceFrom} />);
    expect(screen.getByRole("img", { name: "Deal score 86 of 100, great deal" })).toBeTruthy();
    expect(screen.getByText("Lowest price")).toBeTruthy();
    expect(screen.getByText("-17% vs usual")).toBeTruthy();
    expect(screen.getByRole("meter")).toBeTruthy();
  });

  it("renders SpecSheet, CatalogTable (sortable), GalleryGrid, SizeAdvisor, and PolicyCitation", () => {
    const onAsk = vi.fn();
    render(
      <>
        <SpecSheet product={aeroPhone} rows={["battery", "main_camera", "5g"]} />
        <CatalogTable products={[aeroPhone, lumenPhone, picoPhone]} columns={["battery"]} title="Phones" />
        <GalleryGrid products={[aeroPhone, lumenPhone]} title="Featured" />
        <SizeAdvisor chart={shirtSizeChart} onAsk={onAsk} />
        <PolicyCitation policy={returnPolicy} />
        <FollowUpChips labels={["Compare cameras"]} onSelect={onAsk} />
      </>,
    );
    expect(screen.getByText("5,200")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Price/ }));
    fireEvent.click(screen.getByRole("button", { name: '16" collar' }));
    expect(onAsk).toHaveBeenCalledWith("What shirt size fits a 16 inch neck?");
    expect(screen.getByRole("link", { name: "gqsize.com/returns" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Compare cameras" }));
    expect(onAsk).toHaveBeenCalledWith("Compare cameras");
  });

  it("renders SeatMap, SeatHoldCard, TimeSlots, BookingReceipt, and Checkout cards", () => {
    const onHold = vi.fn();
    const onBook = vi.fn();
    const onConfirm = vi.fn();

    render(
      <>
        <SeatMap map={cinemaMap} onHold={onHold} />
        <SeatHoldCard
          hold={{
            id: "hold-1",
            productId: "night-train",
            seatIds: ["A1", "B1"],
            status: "held",
            expiresAt: new Date(Date.now() + 300_000).toISOString(),
          }}
          map={cinemaMap}
          onPay={vi.fn()}
        />
        <TimeSlots slots={bistroSlots} onBook={onBook} />
        <BookingReceipt
          booking={{
            id: "BK-42",
            status: "booked",
            date: "2026-12-05",
            time: "19:30",
            party: 3,
            contact: { email: "sam@example.com" },
          }}
        />
        <CheckoutConfirm
          lines={[{ productId: "aero-5", quantity: 1 }]}
          titles={{ "aero-5": "Aero 5" }}
          onAnswer={onConfirm}
        />
        <CheckoutHandoff
          checkout={{
            id: "chk-1",
            protocol: "shopify_permalink",
            merchantName: "Volt Mobile",
            lines: [{ productId: "aero-5", title: "Aero 5", quantity: 1, total: usd(51900) }],
            total: usd(51900),
            continueUrl: "https://volt.example/cart/123:1",
            priceChanges: [{ productId: "aero-5", was: usd(49900), now: usd(51900) }],
          }}
          requireChangeAck
        />
        <OrderReceipt
          receipt={{
            id: "inv-1",
            number: "INV-2026-01",
            merchantName: "Volt Mobile",
            issuedAt: "2026-12-03T10:00:00Z",
            lines: [{ productId: "aero-5", title: "Aero 5", quantity: 1, total: usd(51900) }],
            total: usd(51900),
          }}
        />
      </>,
    );

    // Seat selection + hold
    fireEvent.click(screen.getByRole("button", { name: /Row A seat 1, Standard, \$12/ }));
    fireEvent.click(screen.getByRole("button", { name: /Row B seat 1, Premium, \$18/ }));
    fireEvent.click(screen.getByRole("button", { name: "Hold 2 seats" }));
    expect(onHold).toHaveBeenCalledWith({ productId: "night-train", seatIds: ["A1", "B1"] });
    expect(seatLines(cinemaMap, ["A1", "B1"])).toEqual([
      { productId: "night-train", variantId: "nt-std", quantity: 1 },
      { productId: "night-train", variantId: "nt-prem", quantity: 1 },
    ]);

    // Time slot booking requires email + consent
    fireEvent.click(screen.getByRole("button", { name: "More guests" }));
    fireEvent.click(screen.getByRole("radio", { name: "7:30 pm" }));
    const submitBtn = screen.getByRole("button", { name: /Book for 3/ }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Email for the confirmation"), {
      target: { value: "sam@example.com" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(submitBtn);
    expect(onBook).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: "dinner",
        slotId: "s1",
        party: 3,
      }),
    );

    // Checkout confirm + price change ack + Dev toggle
    fireEvent.click(screen.getByRole("button", { name: "Confirm and continue" }));
    expect(onConfirm).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("link", { name: "Pay on Volt Mobile" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Yes, still want it" }));
    expect(screen.getByRole("link", { name: "Pay on Volt Mobile" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Dev" }));
    expect(screen.getByText(/"protocol": "shopify_permalink"/)).toBeTruthy();
  });
});

describe("OpenUI Lang Adapter & Anti-Hallucination Validator", () => {
  it("renders a full OpenUI Lang commerce program hydrated strictly from facts", () => {
    const actions: CommerceActions = { onBuy: vi.fn(), onSay: vi.fn() };
    const program = `
root = Answer([lead, row, size, pol, next])
lead = Lead("Top phone pick and store sizing")
row = Row([pick, deal])
pick = Pick("aero-5", "Longest battery in class", ["battery"])
deal = DealCheck("aero-5")
size = SizeGuide("gqsize-shirts")
pol = Policy("gqsize-returns")
next = Suggestions(["Compare with Lumen X"])
`.trim();

    render(
      <ToteOpenUIRenderer
        program={program}
        facts={facts}
        actions={actions}
        theme="northfield"
        mode="dev"
      />,
    );

    expect(screen.getByRole("heading", { name: "Top phone pick and store sizing" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Aero 5" })).toBeTruthy();
    expect(screen.getByRole("meter")).toBeTruthy();
    expect(screen.getByText(/Classic Shirt Size Chart/)).toBeTruthy();
    expect(screen.getByText(/Free size exchanges within 14 days/)).toBeTruthy();
    expect(screen.getByText("OpenUI Lang Program")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Compare with Lumen X" }));
    expect(actions.onSay).toHaveBeenCalledWith("Compare with Lumen X");
  });

  it("never renders an unknown product ID invented by an LLM", () => {
    render(
      <ToteOpenUIRenderer
        program={`root = Answer([p])\np = Pick("made-up-sku", "Great deal")`}
        facts={facts}
      />,
    );
    expect(screen.getByText(/isn’t in this store’s verified results/)).toBeTruthy();
  });

  it("validates OpenUI Lang programs for zero hallucinated prices and unknown IDs", () => {
    const cleanReply = `Here are your options.\n\n\`\`\`openui-lang\nroot = Answer([c])\nc = Compare(["aero-5", "lumen-x"], [Spec("battery", "Battery", "bar", "high")], "aero-5")\n\`\`\``;
    expect(splitOpenUIReply(cleanReply).prose).toBe("Here are your options.");
    const clean = validateOpenUIProgram(cleanReply, facts);
    expect(clean.hasProgram).toBe(true);
    expect(clean.rendered).toBe(true);
    expect(clean.unknownIds).toEqual([]);
    expect(clean.hallucinatedPrices).toEqual([]);
    expect(clean.unknownKeys).toEqual([]);

    const badProgram = `root = Answer([p])\np = Pick("ghost-id", "Only $299 right now!", ["made_up_spec"])`;
    const flagged = validateOpenUIProgram(badProgram, facts);
    expect(flagged.unknownIds).toEqual(["ghost-id"]);
    expect(flagged.hallucinatedPrices).toEqual(["$299"]);
    expect(flagged.unknownKeys).toEqual(["made_up_spec"]);
  });

  it("exports OpenUI prompt and JSON spec cleanly", () => {
    const prompt = generateOpenUIPrompt();
    expect(prompt).toContain("Compare");
    expect(prompt).toContain("NEVER write a price");
    const spec = generateOpenUISpec();
    expect(spec.name).toBe("@machinecommerce/tote-ui");
    expect(spec.root).toBe("Answer");
    expect(spec.schema).toBeTruthy();
  });
});
