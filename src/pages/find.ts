// Turns a scientific name (as eBird gives it) into the matching bird page.
import type { APIRoute } from 'astro';
import { birdHref, findSpecies } from '../lib/inat';

export const GET: APIRoute = async ({ url, redirect }) => {
  const sci = (url.searchParams.get('sci') ?? '').trim().slice(0, 100);
  const name = (url.searchParams.get('name') ?? '').trim().slice(0, 100);
  if (sci) {
    try {
      const match = await findSpecies(sci);
      if (match) return redirect(birdHref(match), 302);
    } catch (e) {
      console.error(e);
    }
  }
  const q = name || sci;
  return redirect(q ? `/?q=${encodeURIComponent(q)}#results` : '/', 302);
};
