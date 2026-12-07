import { NextResponse } from "next/server";

import type { AddressSuggestion } from "@/app/api/address-autocomplete/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Resolves an address typed "as is" (no pick from the list), e.g. "411 North Tyler St, Big Sandy".
 *
 * The autocomplete list comes from OpenStreetMap, which often knows the street but not the house
 * number or ZIP, and rate-limits a second request inside one second. So a typed address that is
 * missing its ZIP used to be rejected. Order here:
 *   1. US Census geocoder: house-level match with ZIP and coordinates, works without city/state.
 *   2. OpenStreetMap street match, keeping the house number the person typed.
 *   3. ZIP filled from the coordinates (Census ZIP Code Tabulation Area) when still missing.
 */

const CENSUS_ONELINE = "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress";
const CENSUS_COORDS = "https://geocoding.geo.census.gov/geocoder/geographies/coordinates";
const NOMINATIM_SEARCH = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "FiberFastUSA/1.0 (https://fiberfastusa.com)";
const TIMEOUT_MS = 6_000;
const ZCTA_LAYER = "2";
const MIN_QUERY_LENGTH = 5;
const LEADING_HOUSE_NUMBER = /^\s*(\d+[A-Za-z]?(?:-\d+)?)\s+/;

const STATE_ABBR: Record<string, string> = {
  alabama: "AL", alaska: "AK", arizona: "AZ", arkansas: "AR", california: "CA",
  colorado: "CO", connecticut: "CT", delaware: "DE", florida: "FL", georgia: "GA",
  hawaii: "HI", idaho: "ID", illinois: "IL", indiana: "IN", iowa: "IA",
  kansas: "KS", kentucky: "KY", louisiana: "LA", maine: "ME", maryland: "MD",
  massachusetts: "MA", michigan: "MI", minnesota: "MN", mississippi: "MS",
  missouri: "MO", montana: "MT", nebraska: "NE", nevada: "NV",
  "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM", "new york": "NY",
  "north carolina": "NC", "north dakota": "ND", ohio: "OH", oklahoma: "OK",
  oregon: "OR", pennsylvania: "PA", "rhode island": "RI", "south carolina": "SC",
  "south dakota": "SD", tennessee: "TN", texas: "TX", utah: "UT", vermont: "VT",
  virginia: "VA", washington: "WA", "west virginia": "WV", wisconsin: "WI",
  wyoming: "WY", "district of columbia": "DC",
};

interface CensusMatch {
  matchedAddress?: string;
  coordinates?: { x?: number; y?: number };
  addressComponents?: { zip?: string; city?: string; state?: string };
}

interface NominatimHit {
  place_id: number;
  lat: string;
  lon: string;
  address?: {
    house_number?: string; road?: string; city?: string; town?: string; village?: string;
    hamlet?: string; suburb?: string; county?: string; state?: string; postcode?: string; country_code?: string;
  };
}

async function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T | null> {
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

function titleCase(text: string): string {
  return text.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

async function resolveWithCensus(query: string): Promise<AddressSuggestion | null> {
  const params = new URLSearchParams({ address: query, benchmark: "Public_AR_Current", format: "json" });
  const body = await fetchJson<{ result?: { addressMatches?: CensusMatch[] } }>(`${CENSUS_ONELINE}?${params}`);
  const match = body?.result?.addressMatches?.[0];
  const parts = match?.addressComponents;
  const street = match?.matchedAddress?.split(",")[0]?.trim();
  if (!match || !parts?.state || !parts.city || !street || match.coordinates?.x === undefined) return null;
  return {
    id: `census:${match.matchedAddress}`,
    label: match.matchedAddress ?? street,
    street: titleCase(street),
    city: titleCase(parts.city),
    state: parts.state.toUpperCase(),
    zip: parts.zip ?? "",
    lat: String(match.coordinates.y),
    lon: String(match.coordinates.x),
  };
}

async function resolveWithNominatim(query: string, typedHouseNumber: string | null): Promise<AddressSuggestion | null> {
  const params = new URLSearchParams({ q: query, format: "jsonv2", addressdetails: "1", countrycodes: "us", limit: "5" });
  const hits = await fetchJson<NominatimHit[]>(`${NOMINATIM_SEARCH}?${params}`, {
    "User-Agent": USER_AGENT,
    "Accept-Language": "en-US,en",
  });
  const usable = (hits ?? []).filter((hit) => hit.address?.road && hit.address.state);
  const best = usable.find((hit) => hit.address?.house_number === typedHouseNumber) ?? usable[0];
  const a = best?.address;
  if (!best || !a?.road || !a.state) return null;
  const houseNumber = a.house_number ?? typedHouseNumber;
  const street = [houseNumber, a.road].filter(Boolean).join(" ");
  const city = a.city ?? a.town ?? a.village ?? a.hamlet ?? a.suburb ?? a.county ?? "";
  const state = STATE_ABBR[a.state.trim().toLowerCase()] ?? a.state;
  if (!city) return null;
  return {
    id: String(best.place_id),
    label: `${street}, ${city}, ${state}${a.postcode ? ` ${a.postcode}` : ""}`,
    street, city, state, zip: a.postcode ?? "", lat: best.lat, lon: best.lon,
  };
}

async function zipForPoint(lat: string, lon: string): Promise<string> {
  const params = new URLSearchParams({
    x: lon, y: lat, benchmark: "Public_AR_Current", vintage: "Current_Current", layers: ZCTA_LAYER, format: "json",
  });
  const body = await fetchJson<{ result?: { geographies?: Record<string, { ZCTA5?: string }[]> } }>(`${CENSUS_COORDS}?${params}`);
  const areas = Object.values(body?.result?.geographies ?? {}).flat();
  return areas.find((area) => area.ZCTA5)?.ZCTA5 ?? "";
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < MIN_QUERY_LENGTH) return NextResponse.json({ address: null });

  const typedHouseNumber = LEADING_HOUSE_NUMBER.exec(query)?.[1] ?? null;
  let address = (await resolveWithCensus(query)) ?? (await resolveWithNominatim(query, typedHouseNumber));
  if (!address) return NextResponse.json({ address: null });

  if (!address.zip) address = { ...address, zip: await zipForPoint(address.lat, address.lon) };
  // A house-level Census match on the street OSM found pins the exact home and its ZIP.
  if (typedHouseNumber && address.id.startsWith("census:") === false) {
    const exact = await resolveWithCensus(`${address.street}, ${address.city}, ${address.state}`);
    if (exact) address = exact;
  }
  return NextResponse.json({ address: address.zip ? address : null });
}
