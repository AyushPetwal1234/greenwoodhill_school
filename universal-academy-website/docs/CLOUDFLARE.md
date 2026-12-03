# Cloudflare deploy (demo for the school)

Live: **https://ua-demo.hidden-band-24e2.workers.dev** — Worker `ua-demo`, workers.dev only (no custom domain),
built with OpenNext (`@opennextjs/cloudflare`). Local `npm run dev` / `next build` / `next start` are unchanged.

## Redeploy (one command)

```bash
npm run deploy
```

= `scripts/cf-upload-film.mjs` (uploads the campus film to KV only if it changed) → `opennextjs-cloudflare build`
(runs `next build`) → `scripts/cf-postbuild.mjs` (drops the film and local data from the upload, writes `_headers`,
refuses files over 25 MiB) → `wrangler deploy`. `npm run preview` builds and runs it in local workerd.

## How it works on Cloudflare

| Piece | Where |
|---|---|
| Worker entry | `cloudflare/worker.js` wraps `.open-next/worker.js` (generated) |
| Pages, API, proxy.ts (concept cookie) | OpenNext; every route is dynamic, prerender cache = static assets (read-only, no ISR used) |
| Runtime data | D1 database `ua-demo-data` (binding `UA_DB`, table `docs`, one row per former `data/` file) via `src/lib/demo-store.ts`; locally files in `data/` as before. D1 rather than KV because KV reads are edge-cached for 30–60 s: homework took ~48 s to reach the pupil on KV, 0.7 s on D1 |
| Campus film (60 MB, over the 25 MiB asset limit) | KV namespace `UA_DATA`, keys `media/campus-film-<hash>/0..2` (20 MiB chunks), served by the worker with Range/206, ETag, 1-week cache |
| next/image | Cloudflare Images binding `IMAGES` (AVIF/WebP, sizes from `next.config.ts`), results kept in the edge cache |
| Inbox privacy | `/submissions` and `GET /api/forms` need HTTP Basic auth (any user, password = secret `INBOX_PASSWORD`, copy in `~/Projects/Operations/credentials/ua-demo/inbox-password.txt`) |
| No indexing | `X-Robots-Tag: noindex, nofollow` on every response (worker + `_headers`), plus `<meta name="robots">` |
| Secrets | `INBOX_PASSWORD`, `STUDENT_SESSION_SECRET`, `TEACHER_SESSION_SECRET`, `ALUMNI_SESSION_SECRET`, **`ADMIN_PASSWORD`** (`wrangler secret list`) |
| Staff admin (`/admin`) | See below. Content and uploaded files live in the D1 table `docs` under names `cms/…`; files are stored in 1 MB chunks (8 MB max per file) |

## Reset the demo data

```bash
npm run cf:reset-data      # = wrangler d1 execute ua-demo-data --remote --command "DELETE FROM docs"
```

Each former file is one row (`teacher.json`, `student.json`, `alumni.json`, `submissions.json`, `uploads/<id>`);
delete one row to reset only that part, e.g. `--command "DELETE FROM docs WHERE name = 'submissions.json'"`.
The LMS reseeds itself with fresh dates on next use. The film lives in KV (`media/…` keys); leave those alone
(re-upload with `node scripts/cf-upload-film.mjs --force` if they are ever deleted).

## Limits to keep in mind (Workers Free)

- D1: 5M rows read and 100k rows written per day, 5 GB. The database is in APAC (Singapore region), ~50–100 ms per query from India.
- KV (film only): 100k reads per day; each film range request reads 1–3 chunks.
- Workers: 100k requests/day; each image and each film range request is one request.
- Images: 5,000 unique transformations/month free; beyond that new sizes fail (no charge) until next month.
- Worker size ~1.9 MiB gzip (free limit 3 MiB).

## Staff admin (CMS) secrets

Set before deploying, otherwise nobody can sign in to `/admin` on the live site (the local demo password is refused there):

```bash
npx wrangler secret put ADMIN_PASSWORD         # the staff password for ID UAO0101 (use 16+ characters)
npx wrangler secret put ADMIN_SESSION_SECRET   # optional: 32+ random characters; derived from ADMIN_PASSWORD if absent
```

Uploads use D1 rows of at most 1 MB each, so a 8 MB file is 8 rows; the free plan allows 100k row writes a day.
Reset only the CMS: `wrangler d1 execute ua-demo-data --remote --command "DELETE FROM docs WHERE name LIKE 'cms/%'"`
(or Settings, "Reset demo data" in the admin). Payload CMS can replace this admin later, see docs/CMS_DEMO.md.
