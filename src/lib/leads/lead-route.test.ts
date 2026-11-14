import { describe, expect, test } from "vitest";

import { SERVICEABILITY_STATUSES, type ServiceabilityStatus } from "@/lib/serviceability/classify";
import {
  isConversion,
  metaEventForRoute,
  metaEventForStatus,
  routeForStatus,
  type LeadRoute,
} from "./lead-route";

describe("routeForStatus", () => {
  test.each<[ServiceabilityStatus, LeadRoute]>([
    ["live", "fiber"],
    ["coming_soon", "fiber"],
    ["not_serviceable", "alternative"],
    ["unknown", "verify"],
  ])("%s -> %s", (status, expected) => {
    expect(routeForStatus(status)).toBe(expected);
  });

  test("a missing verdict is verified by hand, never refused and never sold as fiber", () => {
    expect(routeForStatus(null)).toBe("verify");
    expect(routeForStatus(undefined)).toBe("verify");
    expect(routeForStatus("")).toBe("verify");
  });

  test("an unrecognised value from the database fails closed", () => {
    expect(routeForStatus("LIVE")).toBe("verify");
    expect(routeForStatus("serviceable")).toBe("verify");
    expect(routeForStatus("whatever the scraper invents next")).toBe("verify");
  });

  test("every status the classifier can produce has a route", () => {
    for (const status of SERVICEABILITY_STATUSES) {
      expect(["fiber", "alternative", "verify"]).toContain(routeForStatus(status));
    }
  });

  test("a confirmed no-fiber address never reaches the fiber pitch", () => {
    expect(routeForStatus("not_serviceable")).not.toBe("fiber");
  });
});

describe("conversion reporting", () => {
  test("only fiber leads are the conversion we pay Meta to find", () => {
    expect(isConversion("fiber")).toBe(true);
    expect(isConversion("alternative")).toBe(false);
    expect(isConversion("verify")).toBe(false);
  });

  test("fiber reports Lead; every other route reports a distinct event", () => {
    expect(metaEventForRoute("fiber")).toBe("Lead");
    expect(metaEventForRoute("alternative")).toBe("SubmitApplication");
    expect(metaEventForRoute("verify")).toBe("SubmitApplication");
  });

  test("the event name agrees with isConversion, so client and server cannot drift apart", () => {
    for (const route of ["fiber", "alternative", "verify"] as const) {
      expect(metaEventForRoute(route) === "Lead").toBe(isConversion(route));
    }
  });

  test("status and route agree on the event name — the pixel and the CAPI call derive it the same way", () => {
    for (const status of SERVICEABILITY_STATUSES) {
      expect(metaEventForStatus(status)).toBe(metaEventForRoute(routeForStatus(status)));
    }
  });

  test("a no-fiber lead is never reported to Meta as a Lead", () => {
    expect(metaEventForStatus("not_serviceable")).not.toBe("Lead");
    expect(metaEventForStatus("unknown")).not.toBe("Lead");
  });
});
