// Bird songs and calls from xeno-canto (https://xeno-canto.org/explore/api), API v3.
// Needs a free key. Without one, or when the API fails, callers get an empty list.
import { XENO_CANTO_KEY } from 'astro:env/server';
import { USER_AGENT } from './inat';

export type Recording = {
  id: string;
  en: string;
  rec: string;
  cnt: string;
  loc: string;
  type: string;
  sex: string;
  stage: string;
  url: string;
  file: string;
  lic: string;
  q: string;
  length: string;
  date: string;
  sono?: { small?: string; med?: string };
};

export const hasXenoCantoKey = () => Boolean(XENO_CANTO_KEY);

/** A few good recordings of one species: songs first, then calls, best quality first. */
export async function recordingsFor(scientificName: string, limit = 4): Promise<Recording[]> {
  if (!XENO_CANTO_KEY) return [];
  const words = scientificName.trim().split(/\s+/);
  if (words.length < 2) return []; // only species (and subspecies) have recordings to match

  const url = new URL('https://xeno-canto.org/api/3/recordings');
  url.searchParams.set('query', `sp:"${words.slice(0, 2).join(' ')}" grp:birds`);
  url.searchParams.set('per_page', '100');
  url.searchParams.set('key', XENO_CANTO_KEY);

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`xeno-canto answered ${res.status}`);
      return [];
    }
    const body = (await res.json()) as { recordings?: Recording[] };
    return pick(body.recordings ?? [], limit);
  } catch (e) {
    console.error('xeno-canto failed', e);
    return [];
  }
}

const quality = (q: string) => ({ A: 0, B: 1, C: 2, D: 3, E: 4 })[q] ?? 5;
const seconds = (len: string) => len.split(':').reduce((acc, part) => acc * 60 + (Number(part) || 0), 0);

function pick(all: Recording[], limit: number): Recording[] {
  // Prefer high quality, and clips short enough to enjoy (10 s to 2 min).
  const good = all
    .filter((r) => r.file && quality(r.q) <= 2)
    .sort((a, b) => {
      const byQuality = quality(a.q) - quality(b.q);
      if (byQuality) return byQuality;
      const fit = (r: Recording) => Math.abs(seconds(r.length) - 45);
      return fit(a) - fit(b);
    });
  const pool = good.length ? good : all.filter((r) => r.file);
  const isSong = (r: Recording) => /song/i.test(r.type);
  const isCall = (r: Recording) => /call/i.test(r.type) && !isSong(r);

  const chosen: Recording[] = [];
  const take = (r: Recording | undefined) => r && !chosen.includes(r) && chosen.length < limit && chosen.push(r);
  const songs = pool.filter(isSong);
  const calls = pool.filter(isCall);
  // Alternate song, call, song, call… then fill with whatever is left.
  for (let i = 0; chosen.length < limit && (i < songs.length || i < calls.length); i++) {
    take(songs[i]);
    take(calls[i]);
  }
  for (const r of pool) take(r);
  return chosen;
}

/** "song", "call", "alarm call, flight call" → "Song", "Call", "Alarm call · Flight call" */
export const typeLabel = (t: string) =>
  (t || 'sound')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join(' · ');

/** https://creativecommons.org/licenses/by-nc-sa/4.0/ → "CC BY-NC-SA 4.0" */
export function licenseName(url: string): string {
  const m = url.match(/licenses\/([a-z-]+)\/([\d.]+)/i);
  if (m) return `CC ${m[1].toUpperCase()} ${m[2]}`;
  if (/publicdomain\/zero/i.test(url)) return 'CC0';
  return 'License';
}

export const licenseUrl = (url: string) => (url.startsWith('//') ? `https:${url}` : url);
