// A small server-side client for the iNaturalist API (https://api.inaturalist.org/v1/docs).
// Reading needs no key. Every call is limited to birds (Aves, taxon 3).

const BASE = 'https://api.inaturalist.org/v1';
export const BIRDS = 3;
export const USER_AGENT = 'TalkBirdToMe/1.0 (bird field guide; Astro)';

export type Photo = {
  id: number;
  attribution: string;
  license_code: string | null;
  url: string;
  square_url?: string;
  medium_url?: string;
  large_url?: string;
  original_dimensions?: { width: number; height: number };
};

export type TaxonSummary = {
  id: number;
  name: string;
  rank: string;
  preferred_common_name?: string;
  observations_count: number;
  iconic_taxon_id: number | null;
  ancestor_ids?: number[];
  default_photo: Photo | null;
  extinct?: boolean;
};

export type ConservationStatus = {
  status: string;
  status_name?: string;
  authority: string | null;
  iucn: number | null;
  url?: string | null;
  place: { display_name: string } | null;
};

export type Taxon = TaxonSummary & {
  wikipedia_summary: string | null;
  wikipedia_url: string | null;
  taxon_photos: { photo: Photo }[];
  ancestors: { id: number; rank: string; name: string; preferred_common_name?: string }[];
  conservation_status: ConservationStatus | null;
  conservation_statuses: ConservationStatus[];
};

export class InatError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new InatError('iNaturalist did not answer', 503);
  }
  if (!res.ok) throw new InatError(`iNaturalist answered ${res.status}`, res.status);
  return res.json() as Promise<T>;
}

export type Page<T> = { data: T[]; total: number; page: number; hasNext: boolean };
export const PER_PAGE = 24;

/** Birds (any rank: species, families, genera…) whose names match the query. */
export async function searchBirds(q: string, page = 1): Promise<Page<TaxonSummary>> {
  const r = await get<{ results: TaxonSummary[]; total_results: number }>('/taxa', {
    q,
    taxon_id: BIRDS,
    is_active: 'true',
    per_page: PER_PAGE,
    page,
  });
  // Within a page, list actual birds (species) before groups like families and genera.
  const isSp = (t: TaxonSummary) => (t.rank === 'species' || t.rank === 'subspecies' ? 0 : 1);
  const data = r.results.map((t, i) => [t, i] as const).sort((a, b) => isSp(a[0]) - isSp(b[0]) || a[1] - b[1]).map(([t]) => t);
  return { data, total: r.total_results, page, hasNext: page * PER_PAGE < r.total_results };
}

/** One bird by iNaturalist id. Null when the id doesn't exist or isn't a bird. */
export async function getBird(id: number): Promise<Taxon | null> {
  try {
    const r = await get<{ results: Taxon[] }>(`/taxa/${id}`);
    const t = r.results[0];
    if (!t || !isBird(t)) return null;
    return t;
  } catch (e) {
    if (e instanceof InatError && (e.status === 404 || e.status === 422)) return null;
    throw e;
  }
}

/** The best species match for a scientific name, used to link eBird sightings to bird pages. */
export async function findSpecies(sciName: string): Promise<TaxonSummary | null> {
  const r = await get<{ results: TaxonSummary[] }>('/taxa', { q: sciName, taxon_id: BIRDS, per_page: 5 });
  const lower = sciName.toLowerCase();
  return r.results.find((t) => t.name.toLowerCase() === lower) ?? r.results[0] ?? null;
}

export type LocalCount = { count: number; taxon: TaxonSummary };

/** Species most often observed (research grade) within `radiusKm` of a point in the last `days` days. */
export async function birdsNear(lat: number, lng: number, radiusKm = 30, days = 30, perPage = 12): Promise<LocalCount[]> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  const r = await get<{ results: LocalCount[] }>('/observations/species_counts', {
    taxon_id: BIRDS,
    lat,
    lng,
    radius: radiusKm,
    d1: since,
    quality_grade: 'research',
    per_page: perPage,
  });
  return r.results;
}

const isBird = (t: TaxonSummary) => t.id === BIRDS || t.iconic_taxon_id === BIRDS || Boolean(t.ancestor_ids?.includes(BIRDS));

/** "American Robin", falling back to the scientific name. */
export const displayName = (t: { preferred_common_name?: string; name: string }) => t.preferred_common_name || t.name;

const kebab = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** /birds/12727-american-robin */
export const birdHref = (t: { id: number; preferred_common_name?: string; name: string }) =>
  `/birds/${t.id}-${kebab(displayName(t))}`;

/** iNaturalist photo URLs come in sizes: square (75), small (240), medium (500), large (1024). */
export const sized = (url: string, size: 'square' | 'small' | 'medium' | 'large') =>
  url.replace(/\/(square|small|medium|large|original|thumb)\.(jpe?g|png|gif)/i, `/${size}.$2`);

/** Wikipedia summaries arrive with a little HTML. Keep only plain emphasis tags, without attributes. */
export function cleanSummary(html: string | null): string | null {
  if (!html) return null;
  const allowed = new Set(['b', 'i', 'em', 'strong']);
  const escaped = html.replace(/<\/?([a-z0-9]+)[^>]*>/gi, (tag, name: string) => {
    const n = name.toLowerCase();
    if (!allowed.has(n)) return '';
    return tag.startsWith('</') ? `</${n}>` : `<${n}>`;
  });
  // Escape any stray angle brackets or ampersands that weren't part of an allowed tag.
  return escaped
    .replace(/&(?!(amp|lt|gt|quot|#\d+|#x[0-9a-f]+);)/gi, '&amp;')
    .replace(/<(?!\/?(b|i|em|strong)>)/g, '&lt;')
    .trim();
}

const IUCN: Record<number, [string, string]> = {
  10: ['LC', 'Least concern'],
  20: ['NT', 'Near threatened'],
  30: ['VU', 'Vulnerable'],
  40: ['EN', 'Endangered'],
  50: ['CR', 'Critically endangered'],
  60: ['EW', 'Extinct in the wild'],
  70: ['EX', 'Extinct'],
};

/** The global (IUCN) conservation status, if iNaturalist has one. */
export function globalStatus(t: Taxon): { code: string; label: string; level: number; url: string | null } | null {
  const all = [t.conservation_status, ...(t.conservation_statuses ?? [])].filter(Boolean) as ConservationStatus[];
  const global = all.find((s) => !s.place && s.authority?.includes('IUCN')) ?? all.find((s) => !s.place);
  const level = global?.iucn ?? (t.extinct ? 70 : null);
  if (level == null || !IUCN[level]) return null;
  const [code, label] = IUCN[level];
  return { code, label, level, url: global?.url ?? null };
}

const LICENSES: Record<string, string> = {
  cc0: 'CC0',
  'cc-by': 'CC BY',
  'cc-by-sa': 'CC BY-SA',
  'cc-by-nd': 'CC BY-ND',
  'cc-by-nc': 'CC BY-NC',
  'cc-by-nc-sa': 'CC BY-NC-SA',
  'cc-by-nc-nd': 'CC BY-NC-ND',
};
export const licenseLabel = (code: string | null) => (code ? (LICENSES[code] ?? code.toUpperCase()) : 'All rights reserved');

/** Let Netlify's CDN keep a rendered page for `seconds`, and browsers for five minutes. */
export function cacheFor(headers: Headers, seconds: number) {
  headers.set('Cache-Control', 'public, max-age=300');
  headers.set('Netlify-CDN-Cache-Control', `public, durable, s-maxage=${seconds}, stale-while-revalidate=${seconds}`);
}

export const fmt = (n: number) => n.toLocaleString('en-US');
