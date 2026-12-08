import { describe, expect, it } from "vitest";
import { buttonStyles } from "./button";

describe("buttonStyles", () => {
  it("control size matches form field heights on mobile and desktop", () => {
    const classes = buttonStyles("secondary", "control");
    // Input/Select: h-11 on mobile, sm:h-9 from the sm breakpoint.
    expect(classes).toContain("h-11");
    expect(classes).toContain("sm:h-9");
  });

  it("danger-outline is a real bordered button, not a text link", () => {
    const classes = buttonStyles("danger-outline", "md");
    expect(classes).toContain("border");
    expect(classes).toContain("bg-white");
    expect(classes).toContain("text-[var(--danger)]");
    expect(classes).toContain("hover:bg-[var(--danger-soft)]");
    expect(classes).toContain("focus-visible:shadow-[var(--shadow-focus)]");
  });

  it("keeps existing sizes unchanged", () => {
    expect(buttonStyles("primary", "sm")).toContain("h-8");
    expect(buttonStyles("primary", "md")).toContain("h-10");
    expect(buttonStyles("primary", "lg")).toContain("h-11");
  });
});
