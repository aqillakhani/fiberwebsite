import { describe, expect, it } from "vitest";

import { readVariantFromSearch, withVariantInUrl } from "./form-variant";

const PAGE = "https://fiberfastusa.com/check-availability";

describe("readVariantFromSearch", () => {
  it("opens the homeowner form when the URL has no form choice", () => {
    expect(readVariantFromSearch("")).toBe("web");
    expect(readVariantFromSearch("?address=100+Main+St")).toBe("web");
  });

  it("opens the full rep form for ?form=rep", () => {
    expect(readVariantFromSearch("?form=rep")).toBe("rep_form");
    expect(readVariantFromSearch("?address=100+Main+St&form=rep")).toBe("rep_form");
  });

  it("ignores any other form value", () => {
    expect(readVariantFromSearch("?form=web")).toBe("web");
    expect(readVariantFromSearch("?form=REP")).toBe("web");
  });
});

describe("withVariantInUrl", () => {
  it("adds ?form=rep and keeps the other parameters", () => {
    const url = withVariantInUrl(`${PAGE}?address=100+Main+St`, "rep_form");

    expect(new URL(url).searchParams.get("form")).toBe("rep");
    expect(new URL(url).searchParams.get("address")).toBe("100 Main St");
  });

  it("removes the parameter when switching back to the homeowner form", () => {
    const url = withVariantInUrl(`${PAGE}?form=rep&address=100+Main+St`, "web");

    expect(new URL(url).searchParams.has("form")).toBe(false);
    expect(new URL(url).searchParams.get("address")).toBe("100 Main St");
  });
});
