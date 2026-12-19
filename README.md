# vibecoding-training
"Vibe Coding with Software Engineering Principles" repository

## Kuching Town Explorer

A React app (Vite, Tailwind CSS, daisyUI, Leaflet) for exploring maps of towns
in Kuching. Kuching North (Petra Jaya) is wired to live OpenStreetMap data:

- Boundary from Nominatim, places from the Overpass API, map tiles from OpenStreetMap
- Results are cached in the browser for 7 days to respect the services' usage policies
- Other towns are listed but not wired yet; add an `osm` entry in `src/data/towns.js`

```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
```

## Deployment

`wrangler deploy` builds the app first (`build.command` in `wrangler.jsonc`
runs `npm run build`) and uploads `dist/`. This works both for Cloudflare's own
Git builds (install with `npm ci`, deploy with `npx wrangler deploy`) and for
the GitHub Actions workflow, which deploys on pushes to `main` or when manually
triggered. Static files in `public/` (such as the earlier
`kuching-map-wireframe.html`) are copied into `dist/` as-is.

The Worker name and static assets directory are configured in `wrangler.jsonc`.
In the repository's Actions settings, set the `CLOUDFLARE_ACCOUNT_ID` and
`CLOUDFLARE_API_TOKEN` secrets. The API token must have permission to deploy
Workers in the specified account.
