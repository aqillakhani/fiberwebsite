/**
 * Which pitch a serviceability verdict earns.
 *
 * The address check has always run before the contact step, but its verdict was ignored: the form stored
 * the status and advanced every visitor to the fiber pitch regardless. That is why only 34% of ad-form
 * leads were sellable while 73% of website leads were, and why reps opened fiber pitches on houses with
 * no fiber. The verdict now picks the branch.
 *
 *   fiber       Sellable now or imminently. Frontier / Kinetic / Brightspeed pitch, and the only route
 *               reported to Meta as a conversion, so the ad account optimises toward serviceable homes.
 *   alternative Confirmed no fiber. Still captured — routed to the cable / wireless pitch we hold
 *               contracts for, never discarded.
 *   verify      The address did not resolve against the footprint. It cannot be refused, or a real
 *               customer whose address merely failed to geocode gets turned away; and it must not pass
 *               as a fiber lead either. Captured and flagged for a rep to check by hand.
 *
 * Takes a loose string because the server reads the status back off the lead row, where it is just text.
 * Anything unrecognised routes to `verify`: an unmeasured verdict must never pass as a sellable one.
 */
export type LeadRoute = "fiber" | "alternative" | "verify";

export function routeForStatus(status: string | null | undefined): LeadRoute {
  switch (status) {
    case "live":
    case "coming_soon":
      return "fiber";
    case "not_serviceable":
      return "alternative";
    default:
      return "verify";
  }
}

/** Only a fiber-route lead counts as the conversion we pay Meta to find. */
export function isConversion(route: LeadRoute): boolean {
  return route === "fiber";
}

export type MetaEventName = "Lead" | "SubmitApplication";

/**
 * Meta event name per route. Non-fiber leads still send an event so the funnel stays visible in Events
 * Manager, but a distinct one, so the ad set optimises on `Lead` = a home that can actually buy fiber.
 * The browser Pixel and the server Conversions API must use the same name for the same lead, or the two
 * stop deduplicating by `event_id` and Meta counts a `Lead` for every submission again — which would
 * silently restore exactly the optimisation we are trying to fix.
 */
export function metaEventForRoute(route: LeadRoute): MetaEventName {
  return route === "fiber" ? "Lead" : "SubmitApplication";
}

export function metaEventForStatus(status: string | null | undefined): MetaEventName {
  return metaEventForRoute(routeForStatus(status));
}
