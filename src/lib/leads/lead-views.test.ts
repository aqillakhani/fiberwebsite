import { describe, expect, it } from "vitest";

import { LEAD_STATUSES, LEGACY_LEAD_STATUSES } from "./lead-status";
import { DEFAULT_LEAD_VIEW, parseLeadView, searchFilter, VIEW_STATUSES } from "./lead-views";

describe("parseLeadView", () => {
  it("accepts a known tab and falls back to the default for anything else", () => {
    expect(parseLeadView("sold")).toBe("sold");
    expect(parseLeadView(["archived", "new"])).toBe("archived");
    expect(parseLeadView("drop table")).toBe(DEFAULT_LEAD_VIEW);
    expect(parseLeadView(undefined)).toBe(DEFAULT_LEAD_VIEW);
  });
});

describe("VIEW_STATUSES", () => {
  it("puts every status, current and legacy, in exactly one bucket", () => {
    const buckets = [VIEW_STATUSES.new, VIEW_STATUSES.working, VIEW_STATUSES.sold, VIEW_STATUSES.dead].flatMap((list) => list ?? []);
    for (const status of [...LEAD_STATUSES, ...LEGACY_LEAD_STATUSES]) {
      expect(buckets.filter((bucket) => bucket === status)).toHaveLength(1);
    }
  });
});

describe("searchFilter", () => {
  it("returns null for an empty search", () => {
    expect(searchFilter("   ")).toBeNull();
    expect(searchFilter(undefined)).toBeNull();
  });

  it("strips characters that would break or widen the PostgREST filter", () => {
    const filter = searchFilter("smith),status.eq.sold(*%") ?? "";
    expect(filter).not.toMatch(/[()%]/);
    expect(filter).toContain("full_name.ilike.*smith status.eq.sold*");
  });

  it("matches the stored digits-only phone when the search looks like a phone number", () => {
    expect(searchFilter("(555) 123-4567")).toContain("phone.ilike.*5551234567*");
    expect(searchFilter("Oscar")).not.toContain("phone.");
  });
});
