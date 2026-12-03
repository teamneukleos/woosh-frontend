import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  PlatformFeeDisclosure,
  platformFeeSentences,
} from "./platform-fee-disclosure";

const render = (rateBps: number | null) =>
  renderToStaticMarkup(createElement(PlatformFeeDisclosure, { rateBps }));

describe("brand platform fee disclosure", () => {
  it("states the configured rate and who pays it", () => {
    const html = render(1500);
    expect(html).toContain("a platform fee of 15% on the creator compensation agreed between your brand and each creator");
    expect(html).toContain("paid by the brand in addition to the creator&#x27;s compensation");
    expect(html).toContain("Creators receive their full agreed compensation.");
    expect(html).toContain("not on your campaign budget");
  });

  it("follows whatever rate the backend returns", () => {
    expect(render(1250)).toContain("12.5%");
    expect(render(1250)).not.toContain("15%");
  });

  it("says the current fee is 0% at 0%", () => {
    const html = render(0);
    expect(html).toContain("The current platform fee is 0%.");
    expect(html).not.toContain("a platform fee of 0%");
  });

  it("stays truthful when the rate could not be loaded", () => {
    const text = platformFeeSentences(null).join(" ");
    expect(text).toContain("shown before you accept each creator");
    expect(text).not.toMatch(/\d+%/);
  });
});
