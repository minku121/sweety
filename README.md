# Sweety

Simple blood glucose tracker. Log up to 4 readings a day (Morning fasting, After breakfast, After lunch, After dinner), check daily/MTD/monthly reports with a trend chart, and get email reminders if you miss readings.

Live app: https://sweety-kohl.vercel.app/
Backend API: https://sweety-29j4.onrender.com/

## Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Recharts
- **Backend:** Express 5, TypeScript, Prisma 6, PostgreSQL, Zod
- **Extras:** Redis (report cache), BullMQ + Nodemailer (daily reminder emails), Docker Compose

## Install

```bash
cd server && npm install
cd ../frontend && npm install
```

## Env variables

Copy values from `.env.example` into `server/.env` and `frontend/.env`.

In `server/.env`:
```env
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/sweety?schema=public
JWT_SECRET=your-secret-key
REDIS_URL=redis://127.0.0.1:6379
SMTP_USER=your-email@gmail.com
SMTP_PASS=your16charapppassword
REMINDER_CRON=0 20 * * *
```

In `frontend/.env`:
```env
server_url=http://127.0.0.1:5000
```

Redis and SMTP are optional. Without them the app still runs, just without caching or sending emails.

## Database setup (Prisma 6)

```bash
cd server
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

The seed script uses `skipDuplicates: true` so re-running it is safe. On a fresh DB it creates a demo account (`demo@sweety.app` / `demo1234`) with sample readings across Nov–Dec 2026.

If you're pointing at a DB that already has the tables from `sql/schema.sql`, mark the baseline migration as applied instead:

```bash
npx prisma migrate resolve --applied 0_init
```

## Running the app

**Backend:**
```bash
cd server
npm run build
npm start
```
Runs on `http://localhost:5000`. Rebuild with `npm run build` after changing files in `src/`.

**Frontend:**
```bash
cd frontend
npm run dev
```
Runs on `http://localhost:5173`. Vite proxies `/api/*` to `server_url` and strips `/api`.

**With Docker (server + Postgres):**
```bash
cd server
docker compose up --build
```
Optional seed inside the container:
```bash
docker compose exec app npm run db:seed
```

## Tests & checks

No automated test suite yet (`server` test script is still the default placeholder). For now:

```bash
cd server && npm run build
cd frontend && npm run build
cd frontend && npm run lint
```

Quick manual checks:
- Sign up, log in, refresh page (calls `/api/me/info`, logs out automatically if token is invalid/401).
- Try bad reading inputs: empty value, `< 40`, `> 600`, decimal, future date, duplicate slot, 5th reading same day.
- Try `GET /api/readings?page=1&limit=20` and `?page=2&limit=20`.
- Open Reports -> check Daily, Month-to-date, Monthly, chart toggle, and an empty date.
- Hit `POST http://localhost:5000/reminders/run` with Bearer token to trigger the BullMQ job (`202 Accepted`).

## API routes

Everything except `/register` and `/login` needs `Authorization: Bearer <token>`.

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/register` | Create user (`username`, `email`, `password`) |
| `POST` | `/login` | Login, returns JWT (1d) |
| `GET` | `/me/info` | Logged-in user profile |
| `GET` | `/readings` | List readings (`page`, `limit`, `today=true`, `date`, `from`, `to`) |
| `POST` | `/readings` | Add reading (Zod validated) |
| `PUT` | `/readings/:id` | Edit reading |
| `DELETE` | `/readings/:id` | Delete reading |
| `GET` | `/reports/daily` | Daily stats + readings by slot (`?date=`) |
| `GET` | `/reports/mtd` | Month-to-date stats (`?date=`) |
| `GET` | `/reports/monthly` | Previous full month stats (`?date=`) |
| `POST` | `/reminders/run` | Manually trigger daily reminder job |

## Bonus tasks

- **Done:** Pagination on `GET /readings` (`?page=1&limit=20`) + UI controls
- **Done:** Recharts line chart on MTD and Monthly reports (`Daily avg` / `All readings`, 70 & 180 mg/dl lines)
- **Done:** `server/docker-compose.yml` + `server/Dockerfile` (Postgres + API)
- **Done:** Redis caching for reports (5 min TTL, cleared per user on add/edit/delete)
- **Done:** BullMQ + Nodemailer daily reminder job at 8:00 PM for users with `< 4` readings today
- **Not done:** React Testing Library tests, Doctor role

## Challenges & things fixed along the way

- **Vercel 404 on `/api/*`:** Vite proxy only works in dev, so production calls hit Vercel directly and 404'd. Added `frontend/vercel.json` to rewrite `/api/:path*` to Render.
- **Redis TLS SNI error:** Layerbase `rediss://` rejected connections without SNI `servername`, and `node-redis` retried forever blocking `app.listen`. Passed `servername` in both `node-redis` and BullMQ's `ioredis` config and capped startup retries.
- **Express `req.user` & cookie mismatch:** Added `src/types/express.d.ts` for `req.user` and switched `authMiddleWare` from `req.cookies.token` to `Authorization: Bearer <token>`.
- **Postgres `DATE` timezone shift:** Dates shifted in IST (+5:30). Fixed using `TO_CHAR` in SQL and UTC midnight + `.toISOString().slice(0, 10)` in Prisma.
- **Prisma 8 vs 6:** `prisma@latest` installed Prisma 8 which wants a contract-driven setup, ESM, TS >= 5.9, and `pg` adapter. Reverted to Prisma 6 (`6.19.3`) since it fits this CommonJS setup cleanly.
- **Windows `EPERM` lock:** `prisma generate` failed while `node dist/server.js` was running because the query engine DLL was locked. Stopping the server first fixed it.
- **Chart ordering & pagination limit:** Reversing `date DESC, slot ASC` flipped slots backwards inside the same day, so sorted explicitly in JS. Also passed `limit=124` (4 x 31) in `MonthlyChart` so months with >20 readings don't get cut off.
- **Signup notice disappearing:** Updating `window.location.hash` after signup fired `hashchange` and wiped the notice. Fixed by only clearing it on explicit navigation.

## Notes

### Why I moved from raw `pg` to Prisma 6
Started with plain `pg` + `sql/schema.sql`, which got annoying fast: keeping TS types in sync with manual SQL, no migration history, raw Postgres error codes (`22P02`, `23505`), and repeating `TO_CHAR` everywhere for dates. Switching to Prisma 6 gave generated types, `prisma migrate`, `prisma db seed`, and much cleaner queries/aggregates. (Prisma doesn't support `CHECK` constraints directly in `schema.prisma`, so the `40-600` rule is checked by Zod in code and by the DB constraint in `sql/schema.sql`.)

### Assumptions
- Glucose values are whole numbers between `40` and `600` mg/dl.
- Max 4 readings/day, one per slot.
- Status badges: Low `< 70`, Normal `70-180`, High `> 180` mg/dl.
- "Today" and the 8:00 PM reminder cron use the server's local timezone.

### What I'd improve with more time
- Add automated tests (Vitest + Supertest for API, React Testing Library for the form, Playwright for flows).
- Add Zod validation on auth routes (`400`/`409` instead of `500`), move `userController` DB call to a service, and switch JWT from `localStorage` to `httpOnly` cookies + rate limiting.
- Lazy-load Recharts so the main frontend bundle drops under 500 kB.
- Add a Redis service to `server/docker-compose.yml` and a `/health` endpoint.
- Store per-user timezones so daily reminders fire at 8:00 PM local time for each user.
- Include the `valid_glucose_value` `CHECK` constraint directly inside `0_init/migration.sql` for fresh Docker databases.
