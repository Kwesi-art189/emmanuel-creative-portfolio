import { describe, expect, it } from "vitest";
import { categories, filterProducts, products } from "./products";
import { businessEmail, enquiryText, enquiryUrl } from "./enquiry";

const sample = {
  name: "Alex & Sam",
  email: "alex@example.com",
  category: "Tumblers",
  design: "Blush shimmer tumbler",
  details: "A rose-gold name design.\nQuantity: 2",
};

describe("29 Eleven product gallery", () => {
  it("uses all 31 unique supplied photo ids", () => {
    expect(products).toHaveLength(31);
    expect(new Set(products.map(product => product.id)).size).toBe(31);
    expect(
      [...products.map(product => product.id)].sort((a, b) => a - b)
    ).toEqual(Array.from({ length: 31 }, (_, i) => i + 1));
  });
  it("has photos for each requested category", () => {
    for (const category of categories.slice(1))
      expect(filterProducts(category, "").length).toBeGreaterThan(0);
  });
  it("filters independently by category and case-insensitive search", () => {
    expect(
      filterProducts("Jewelry", "ROSE").map(product => product.id)
    ).toEqual([24]);
    expect(filterProducts("Tumblers", " leaf ")).toHaveLength(0);
    expect(filterProducts("All designs", "blush").length).toBeGreaterThan(1);
    expect(
      filterProducts("All designs", "no-matching-design-xyz")
    ).toHaveLength(0);
    expect(filterProducts("All designs", "   ")).toHaveLength(31);
  });
  it("references exact public managed images with accurate responsive widths", () => {
    for (const product of products) {
      expect(product.src).toMatch(/^\/manus-storage\/public\/.+\.webp$/);
      expect(product.thumb).toMatch(/^\/manus-storage\/public\/.+\.webp$/);
      expect(product.width).toBeGreaterThan(0);
      expect(product.thumbWidth).toBeLessThanOrEqual(product.width);
      expect(product.thumbHeight).toBeLessThanOrEqual(product.height);
    }
  });
});

describe("29 Eleven email enquiries", () => {
  it("uses the user-provided email exactly", () =>
    expect(businessEmail).toBe("Info.beautifulday1@gmail.com"));
  it("includes selected design and contact details in the draft", () => {
    const text = enquiryText(sample);
    expect(text).toContain("Name: Alex & Sam");
    expect(text).toContain("Reply email: alex@example.com");
    expect(text).toContain("Gallery inspiration: Blush shimmer tumbler");
    expect(text).toContain("Quantity: 2");
  });
  it("encodes subject and body without injecting extra mailto fields", () => {
    const url = enquiryUrl({
      ...sample,
      name: "A?bcc=unexpected@example.com&",
      details: "Café + rose gold #1\nTwo names",
    });
    expect(url.startsWith("mailto:Info.beautifulday1@gmail.com?subject=")).toBe(
      true
    );
    expect(url.split("&")).toHaveLength(2);
    const body = new URLSearchParams(url.split("?")[1]).get("body");
    expect(body).toContain("A?bcc=unexpected@example.com&");
    expect(body).toContain("Café + rose gold #1\nTwo names");
  });
  it("omits unused gallery inspiration from a general enquiry", () => {
    expect(enquiryText({ ...sample, design: "" })).not.toContain(
      "Gallery inspiration:"
    );
  });
});
