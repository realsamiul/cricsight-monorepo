import venuesJson from "@/data/venues.json";
import weatherJson from "@/data/weather-demo.json";

export type VenueRow = {
  id: number;
  name: string;
  city: string;
  matches: number;
  capacity: number | null;
  floodlight: boolean | null;
  image_path: string | null;
  latitude: number | null;
  longitude: number | null;
  country: string | null;
};

/** Every ground in the archive, busiest first. Coordinates via Open-Meteo geocoding. */
export const venues: VenueRow[] = venuesJson as VenueRow[];

/** Deterministic stadium photography (Unsplash, credited in the footer). */
export const venueImage = (name: string) => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return `/venue/stadium-${h % 10}.jpg`;
};

export const venueByName = (name: string) => venues.find((v) => v.name === name) ?? null;
export const venueById = (id: number) => venues.find((v) => v.id === id) ?? null;

/** Venues that have coordinates can show live conditions. */
export const hasCoords = (v: VenueRow) => v.latitude != null && v.longitude != null;

// ─── Weather (Open-Meteo, free, no key) ──────────────────────────────────────
export type CurrentWeather = {
  temperature_2m: number;
  weather_code: number;
  precipitation: number;
  wind_speed_10m: number;
};

export type DailyWeather = {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_probability_max: number[];
};

export const WEATHER_CODES: Record<number, { label: string; icon: "sun" | "cloud" | "rain" }> = {
  0: { label: "Clear", icon: "sun" },
  1: { label: "Mainly clear", icon: "sun" },
  2: { label: "Partly cloudy", icon: "cloud" },
  3: { label: "Overcast", icon: "cloud" },
  45: { label: "Fog", icon: "cloud" },
  48: { label: "Rime fog", icon: "cloud" },
  51: { label: "Light drizzle", icon: "rain" },
  53: { label: "Drizzle", icon: "rain" },
  55: { label: "Heavy drizzle", icon: "rain" },
  61: { label: "Light rain", icon: "rain" },
  63: { label: "Rain", icon: "rain" },
  65: { label: "Heavy rain", icon: "rain" },
  71: { label: "Light snow", icon: "rain" },
  80: { label: "Rain showers", icon: "rain" },
  81: { label: "Rain showers", icon: "rain" },
  82: { label: "Violent showers", icon: "rain" },
  95: { label: "Thunderstorm", icon: "rain" },
  96: { label: "Thunderstorm", icon: "rain" },
  99: { label: "Thunderstorm", icon: "rain" },
};

export const describeWeather = (code: number) =>
  WEATHER_CODES[code] ?? { label: "Unknown", icon: "cloud" as const };

/** Bundled snapshot so the demo renders without a network call. */
export const weatherDemo = weatherJson as {
  venue: string;
  city: string;
  data: { current: CurrentWeather; daily: DailyWeather };
};

/** Fetch live conditions for any venue with coordinates (client-side). */
export async function fetchWeather(lat: number, lon: number) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code,precipitation,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&forecast_days=5&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`weather ${res.status}`);
  return (await res.json()) as { current: CurrentWeather; daily: DailyWeather };
}
