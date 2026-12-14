// Recent sightings from eBird API 2.0 (https://documenter.getpostman.com/view/664302/S1ENwy59).
// Needs a free key. Without one, or when the API fails, callers get null and the section hides.
import { EBIRD_KEY } from 'astro:env/server';
import { USER_AGENT } from './inat';

export type Sighting = {
  speciesCode: string;
  comName: string;
  sciName: string;
  locName: string;
  obsDt: string;
  howMany?: number;
  locationPrivate: boolean;
};

export const SEATTLE = { lat: 47.6062, lng: -122.3321, name: 'Seattle' };

export const hasEbirdKey = () => Boolean(EBIRD_KEY);

/** The latest sighting of each species reported within `distKm` of a point over the last `days` days. */
export async function recentNear(lat: number, lng: number, days = 7, distKm = 25): Promise<Sighting[] | null> {
  if (!EBIRD_KEY) return null;
  const url = new URL('https://api.ebird.org/v2/data/obs/geo/recent');
  url.searchParams.set('lat', lat.toFixed(2));
  url.searchParams.set('lng', lng.toFixed(2));
  url.searchParams.set('back', String(days));
  url.searchParams.set('dist', String(distKm));
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'X-eBirdApiToken': EBIRD_KEY, 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`eBird answered ${res.status}`);
      return null;
    }
    const all = (await res.json()) as Sighting[];
    // Leave out hybrids, "sp." and slash entries: they don't map to a single species page.
    return all.filter((s) => !/ sp\.|\/| x |\(hybrid\)/i.test(`${s.comName} ${s.sciName}`));
  } catch (e) {
    console.error('eBird failed', e);
    return null;
  }
}

/** "2026-12-13 08:42" → "Dec 13" */
export const shortDate = (obsDt: string) =>
  new Date(obsDt.replace(' ', 'T')).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
