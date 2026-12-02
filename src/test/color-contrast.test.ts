import { describe, expect, it } from "vitest";
import {
  DARK_TEXT,
  LIGHT_TEXT,
  contrastRatio,
  isLightColor,
  parseHexColor,
  readableTextOn,
} from "@/lib/color-contrast";

describe("color-contrast", () => {
  it("parses 3 and 6 digit hex colors", () => {
    expect(parseHexColor("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHexColor("81592e")).toEqual({ r: 129, g: 89, b: 46 });
    expect(parseHexColor("not-a-color")).toBeNull();
  });

  it("uses white text on dark brand colors", () => {
    for (const hex of ["#000000", "#5B1A2E", "#3F4F2A", "#1E3A5F", "#81592e", "#C91E7C", "#784030"]) {
      expect(isLightColor(hex)).toBe(false);
      expect(readableTextOn(hex)).toBe(LIGHT_TEXT);
    }
  });

  it("uses dark text on light brand colors", () => {
    for (const hex of ["#FFFFFF", "#F5E6D3", "#F8C8DC", "#FFF8E7", "#E3DAD1"]) {
      expect(isLightColor(hex)).toBe(true);
      expect(readableTextOn(hex)).toBe(DARK_TEXT);
    }
  });

  it("always picks the text color with the best contrast", () => {
    for (const hex of ["#dc8687", "#D6B3AD", "#8B6239", "#22C55E", "#FACC15"]) {
      const chosen = readableTextOn(hex);
      const other = chosen === LIGHT_TEXT ? DARK_TEXT : LIGHT_TEXT;
      expect(contrastRatio(hex, chosen)).toBeGreaterThanOrEqual(contrastRatio(hex, other));
    }
  });

  it("treats invalid colors as dark (white text)", () => {
    expect(isLightColor("")).toBe(false);
    expect(isLightColor(undefined)).toBe(false);
  });
});
