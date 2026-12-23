import "server-only";
import { iso31662 } from "iso-3166";

const countries = new Intl.DisplayNames(["en"], { type: "region" });
const regions = new Map(iso31662.map((r) => [r.code, r.name]));

export function countryName(code: string) {
  if (code === "ZZ") return "Unknown country";
  try {
    return countries.of(code) ?? code;
  } catch {
    return code;
  }
}

export const regionName = (country: string, region: string) => (region ? (regions.get(`${country}-${region}`) ?? region) : "Region unknown");

/** Every country, for the team's ad form. */
export const COUNTRY_CODES = [...new Set(iso31662.map((r) => r.code.slice(0, 2)))]
  .map((code) => ({ code, name: countryName(code) }))
  .sort((a, b) => a.name.localeCompare(b.name));

/**
 * Roughly where a request came from. Vercel works this out and sets these two
 * headers itself; we never read or keep the IP address or the city.
 */
export function placeOf(h: { get(name: string): string | null }) {
  return { country: h.get("x-vercel-ip-country"), region: h.get("x-vercel-ip-country-region") };
}
