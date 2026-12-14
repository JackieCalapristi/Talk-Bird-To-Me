// Places for the "near…" sections on the home page. Pick one with ?near=<slug>,
// or pass ?lat=&lng= (rounded to 0.1°, about 10 km) for "near you".

export type Place = { slug: string; name: string; lat: number; lng: number };

export const PLACES: Place[] = [
  { slug: 'seattle', name: 'Seattle', lat: 47.6062, lng: -122.3321 },
  { slug: 'portland', name: 'Portland', lat: 45.5152, lng: -122.6784 },
  { slug: 'vancouver', name: 'Vancouver', lat: 49.2827, lng: -123.1207 },
  { slug: 'san-francisco', name: 'San Francisco', lat: 37.7749, lng: -122.4194 },
  { slug: 'los-angeles', name: 'Los Angeles', lat: 34.0522, lng: -118.2437 },
  { slug: 'san-diego', name: 'San Diego', lat: 32.7157, lng: -117.1611 },
  { slug: 'phoenix', name: 'Phoenix', lat: 33.4484, lng: -112.074 },
  { slug: 'denver', name: 'Denver', lat: 39.7392, lng: -104.9903 },
  { slug: 'austin', name: 'Austin', lat: 30.2672, lng: -97.7431 },
  { slug: 'chicago', name: 'Chicago', lat: 41.8781, lng: -87.6298 },
  { slug: 'minneapolis', name: 'Minneapolis', lat: 44.9778, lng: -93.265 },
  { slug: 'new-orleans', name: 'New Orleans', lat: 29.9511, lng: -90.0715 },
  { slug: 'miami', name: 'Miami', lat: 25.7617, lng: -80.1918 },
  { slug: 'atlanta', name: 'Atlanta', lat: 33.749, lng: -84.388 },
  { slug: 'washington-dc', name: 'Washington, DC', lat: 38.9072, lng: -77.0369 },
  { slug: 'new-york', name: 'New York', lat: 40.7128, lng: -74.006 },
  { slug: 'boston', name: 'Boston', lat: 42.3601, lng: -71.0589 },
  { slug: 'toronto', name: 'Toronto', lat: 43.6532, lng: -79.3832 },
  { slug: 'honolulu', name: 'Honolulu', lat: 21.3069, lng: -157.8583 },
  { slug: 'anchorage', name: 'Anchorage', lat: 61.2181, lng: -149.9003 },
  { slug: 'london', name: 'London', lat: 51.5072, lng: -0.1276 },
  { slug: 'mexico-city', name: 'Mexico City', lat: 19.4326, lng: -99.1332 },
];

export const DEFAULT_PLACE = PLACES[0];

/** The place a home-page URL asks for: ?lat=&lng= ("near you"), ?near=<slug>, or Seattle. */
export function placeFromUrl(url: URL): Place & { custom: boolean } {
  const lat = Number(url.searchParams.get('lat'));
  const lng = Number(url.searchParams.get('lng'));
  if (url.searchParams.has('lat') && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    const r = (n: number) => Math.round(n * 10) / 10;
    return { slug: 'here', name: 'you', lat: r(lat), lng: r(lng), custom: true };
  }
  const slug = url.searchParams.get('near');
  return { ...(PLACES.find((p) => p.slug === slug) ?? DEFAULT_PLACE), custom: false };
}
