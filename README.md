# Talk Bird To Me 🐦

A hand-drawn field guide to birds. Search any bird, flip through photos, read a short summary, listen to its songs and calls, and see what's been spotted nearby this week: pick a city from the dropdown (Seattle by default) or tap “Near me”.

It's the sibling of [Talk Plant To Me](https://talk-plant-to-me.netlify.app), built with [Astro](https://astro.build). The look is black ink on white paper: wobbly outlines, dotted and hatched fills, and little doodles, all drawn for this site. Bird photos stay in full colour inside their ink frames.

**Live:** https://talk-bird-to-me.netlify.app

## Where the data comes from

| Section | Source | Key? |
| --- | --- | --- |
| Search, bird pages, photos, Wikipedia summary, family/order, IUCN status, sighting counts, "Around Seattle lately" | [iNaturalist API](https://api.inaturalist.org/v1/docs) | No key needed |
| "Hear it": songs and calls on each bird page | [xeno-canto API v3](https://xeno-canto.org/explore/api) | `XENO_CANTO_KEY` (optional) |
| "Spotted near … this week" on the home page | [eBird API 2.0](https://documenter.getpostman.com/view/664302/S1ENwy59) | `EBIRD_KEY` (optional) |

Every key is optional. If a key is missing or an API is down, its section hides itself and the rest of the site keeps working. Each photo and recording shows its own credit and license.

## How it works

Pages render on the server (a Netlify Function), so keys never reach the browser. The home page takes `?near=<city>` or `?lat=&lng=` (rounded to about 10 km) for its nearby sections. Netlify's CDN caches rendered pages (`Netlify-CDN-Cache-Control`): bird pages for a week, search and the home page for an hour.

| What | Where |
| --- | --- |
| API clients | `src/lib/inat.ts`, `src/lib/xenocanto.ts`, `src/lib/ebird.ts` |
| Home, search, nearby sightings | `src/pages/index.astro` |
| Cities in the place dropdown | `src/lib/places.ts` |
| Bird page | `src/pages/birds/[slug].astro` |
| Audio player | `src/components/Songs.astro` |
| eBird name → bird page redirect | `src/pages/find.ts` |
| Ink styles, title and doodles | `src/styles/global.css`, `src/components/Title.astro`, `src/components/Doodle.astro`, `src/layouts/Base.astro` |

## Run it locally

Requires Node 20.3+.

```bash
cp .env.example .env   # optional: paste your keys after XENO_CANTO_KEY= and EBIRD_KEY=
npm install
npm run dev            # http://localhost:4321
```

Keys:
- **xeno-canto:** register at https://xeno-canto.org, verify your email, then copy the key from https://xeno-canto.org/account
- **eBird:** request one at https://ebird.org/api/keygen

## Deploy

On Netlify, link this repo and add `XENO_CANTO_KEY` and `EBIRD_KEY` as environment variables (Site configuration → Environment variables). `netlify.toml` has the build settings.
