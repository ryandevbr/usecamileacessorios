import { afterEach, describe, expect, it } from "vitest";
import { readableOn } from "@/lib/cart-math";
import {
  applyStoreTheme,
  buildRootThemeCss,
  getStoreThemeVariables,
  normalizeThemeColor,
} from "@/lib/store-theme";

describe("store-theme dynamic CSS variables", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("style");
  });

  it("injects custom dark-primary STORE_CONFIG.theme colors onto document.documentElement", () => {
    const customTheme = {
      primary: "#1E3A5F",
      primaryHover: "#162C49",
      secondary: "#EFF6FF",
      background: "#FFFFFF",
      surface: "#F1F5F9",
      foreground: "#0F172A",
      mutedForeground: "#64748B",
    };

    applyStoreTheme(customTheme, "Loja Azul");

    const style = document.documentElement.style;
    expect(style.getPropertyValue("--primary")).toBe("#1E3A5F");
    expect(style.getPropertyValue("--primary-hover")).toBe("#162C49");
    expect(style.getPropertyValue("--primary-foreground")).toBe("#FFFFFF");
    expect(style.getPropertyValue("--ring")).toBe("#1E3A5F");
    expect(style.getPropertyValue("--secondary")).toBe("#EFF6FF");
    expect(style.getPropertyValue("--secondary-foreground")).toBe("#0F172A");
    expect(style.getPropertyValue("--accent")).toBe("#EFF6FF");
    expect(style.getPropertyValue("--background")).toBe("#FFFFFF");
    expect(style.getPropertyValue("--card")).toBe("#FFFFFF");
    expect(style.getPropertyValue("--popover")).toBe("#FFFFFF");
    expect(style.getPropertyValue("--surface")).toBe("#F1F5F9");
    expect(style.getPropertyValue("--muted")).toBe("#F1F5F9");
    expect(style.getPropertyValue("--foreground")).toBe("#0F172A");
    expect(style.getPropertyValue("--card-foreground")).toBe("#0F172A");
    expect(style.getPropertyValue("--muted-foreground")).toBe("#64748B");
  });

  it("picks dark --primary-foreground automatically when primary is light", () => {
    const pastelTheme = {
      primary: "#F3D5E1",
      primaryHover: "#E8B9CC",
      secondary: "#FDF2F8",
      background: "#FFFFFF",
      surface: "#FBF7F9",
      foreground: "#1C1917",
      mutedForeground: "#78716C",
    };

    const vars = getStoreThemeVariables(pastelTheme);
    expect(vars["--primary"]).toBe("#F3D5E1");
    expect(vars["--primary-foreground"]).toBe("#1C1917");
    expect(readableOn("#F3D5E1")).toBe("dark");
    expect(readableOn("#1E3A5F")).toBe("light");
  });

  it("expands 3-digit hex colors, derives hover when omitted, and builds SSR root CSS", () => {
    expect(normalizeThemeColor("#abc", "#000000")).toBe("#AABBCC");
    expect(readableOn("#fff")).toBe("dark");
    expect(readableOn("#000")).toBe("light");

    const css = buildRootThemeCss({
      primary: "#c28",
      secondary: "#eee",
      background: "#fff",
      surface: "#f5f5f5",
      foreground: "#111",
      mutedForeground: "#666",
    });

    expect(css).toContain(":root{");
    expect(css).toContain("--primary:#CC2288;");
    expect(css).toContain("--primary-foreground:#FFFFFF;");
    expect(css).toContain("--background:#FFFFFF;");
    expect(css).toContain("--surface:#F5F5F5;");
    expect(css).toContain("--foreground:#111111;");
    expect(css).toMatch(/--primary-hover:#[0-9A-F]{6};/);
  });
});
