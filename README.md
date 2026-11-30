# Workout Buddy

Workout Buddy is a mobile-first web app for tracking strength training. It logs your sets, suggests when to go heavier, keeps a streak, and pairs you with a training buddy who keeps you accountable.

It is the ESILV Software Engineering (A4) team project of Youssef Damak (Product Owner), Valentina Candia (Scrum Master), Amani Brahimi and Soukaina Bahami. Requirements live in the Jira project `SCRUM` at workout-buddy.atlassian.net.

## Features

| Jira epic | What the app does |
| --- | --- |
| SCRUM-5 Account & Profile | Register, log in and log out, plus a training profile (goal, level, training days, gym, buddy opt-in, calorie target). You can also change your password or delete your account (GDPR). |
| SCRUM-6 Workout Logging | Start an empty workout or one from a template, log reps and weight per set, edit or remove sets, use the rest timer, and save a workout as a template. |
| SCRUM-7 Progress Tracking | History from newest to oldest, a chart per exercise (top weight, estimated 1RM, volume) and personal records that update automatically. |
| SCRUM-8 Progression Suggestions | Rule-based suggestions, no machine learning. When you hit your target in 2 sessions in a row, the app suggests a small increase (+2.5 kg, +1 kg under 20 kg, or +1 rep for bodyweight). You can accept, adjust or dismiss it. An exercise with 4 sessions without progress is flagged as a plateau. |
| SCRUM-9 Buddy System | Candidates are ranked by goal, level, shared training days and gym. A pairing happens only after a request is accepted. You see each other's streaks and shared workouts, and either person can end the pairing at any time. |
| SCRUM-10 Notifications | Notifications for a missed planned session, a streak at risk, and when your buddy finishes a workout. You can set a daily maximum and quiet hours, or switch them off. |
| SCRUM-11 Exercise Library | 40 exercises in English and French, filterable by muscle group and equipment, each with an embedded YouTube demo. |
| SCRUM-12 Nutrition Logging | Search the Open Food Facts database or add food manually. Shows today's calories and macros against your target, plus a 7-day chart. |
| SCRUM-13 Administration | Admins can view, suspend, reactivate and delete accounts, and add, edit or remove exercises. Removing an exercise keeps past workouts that used it. |
| AI Coach (extra) | A chat coach that sees your recent workouts, records and today's food. It uses Google Gemini on the free tier and is optional. |

The app is in English and French, and lets you use kg or lb. It installs as a PWA on a phone.

## Stack

- **API** (`server/`): Node.js and Express 5. Auth uses JWT and passwords are hashed with bcrypt. Requests are validated with Zod.
- **Database**: MongoDB Atlas through Mongoose (Lab 7, Jira epic SCRUM-61). The entities are being moved one by one from PostgreSQL (`pg` and plain SQL migrations), so until that migration is finished the API still needs the local Postgres for the entities that have not moved yet.
- **Web app** (`client/`): React 19, Vite, React Router, TanStack Query, i18next and vite-plugin-pwa.
- **Tests**: Vitest and Supertest. They run against a throwaway in-memory MongoDB (`mongodb-memory-server`) and a real PostgreSQL started by `embedded-postgres`, so nothing needs to be installed. The tests never touch the Atlas cluster. The first run downloads a MongoDB binary (about 100 to 200 MB). There is also a Playwright smoke test in `e2e/`.
- **CI**: GitHub Actions runs lint, tests with coverage thresholds (80 % lines, functions and statements, 70 % branches) and the client build.

## Run it locally

You need Node.js 20 or newer and a MongoDB Atlas connection string. Use three terminals.

**MongoDB Atlas (once per team).** One person creates a free cluster at https://www.mongodb.com/atlas, adds a database user and allows network access, then shares the connection string privately with the team. Each developer puts it in `server/.env`:

```
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/workoutbuddy?retryWrites=true&w=majority
```

If the password contains special characters such as `@`, `:` or `/`, write them URL-encoded (`@` becomes `%40`), or choose a password with letters and digits only. Never commit `.env`; keep the real string in `.env` and in the `MONGO_URI` GitHub secret only. The API refuses to start without it and prints `Connected to MongoDB: workoutbuddy` when the connection works.

```bash
# 1. Database. A real Postgres downloaded through npm, so there's nothing to install.
cd server
npm install
copy .env.example .env        # macOS/Linux: cp .env.example .env
npm run db

# 2. API on http://localhost:4000
cd server
npm run seed:demo              # optional: demo users and 4 weeks of workouts
npm run dev

# 3. Web app on http://localhost:5173
cd client
npm install
npm run dev
```

The demo accounts are `joe@demo.dev` (admin) and `sara@demo.dev`, both with the password `password123`.
If you prefer Docker for the database, run `docker compose up -d` instead of `npm run db`.

To turn on the AI coach, get a free key at https://aistudio.google.com/apikey, put it in `GEMINI_API_KEY` in `server/.env`, and restart the API.

## Scripts

| Where | Command | What it does |
| --- | --- | --- |
| server | `npm run dev` | Starts the API with auto-reload. It connects to MongoDB, runs the remaining Postgres migrations and seeds the exercise library on start. |
| server | `npm test` | Runs all API tests against a temporary in-memory MongoDB and Postgres. |
| server | `npm test -- --coverage` | Runs the same tests with a coverage report and thresholds. |
| server | `npm run lint` | ESLint (Standard style). |
| server | `npm run seed:demo` | Resets and creates the demo users and data. |
| client | `npm run dev` / `npm run build` | Runs the dev server, or builds for production. |
| client | `npm run lint` | oxlint. |

## API overview

All routes are under `/api` and return JSON. Every route except register, login and health needs the header `Authorization: Bearer <token>`.

| Resource | Routes |
| --- | --- |
| Auth & account | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET/PATCH/DELETE /me`, `PUT /me/password` |
| Profile | `GET/PUT /profile` |
| Exercises | `GET /exercises?muscle=&equipment=&q=`, `GET /exercises/:id`, and `POST/PUT/DELETE /exercises/:id` (admin only) |
| Workouts | `GET/POST /workouts`, `GET /workouts/active`, `GET/PUT/DELETE /workouts/:id`, `POST/DELETE /workouts/:id/exercises/:entryId`, `POST /workouts/:id/exercises/:entryId/sets`, `PUT/DELETE /workouts/:id/sets/:setId`, `POST /workouts/:id/finish` |
| Templates | `GET/POST /templates`, `POST /templates/from-workout/:workoutId`, `GET/PUT/DELETE /templates/:id` |
| Progress | `GET /progress/summary`, `GET /progress/records`, `GET /progress/exercises`, `GET /progress/exercises/:id` |
| Suggestions | `GET /suggestions`, `POST /suggestions/:id/accept`, `POST /suggestions/:id/dismiss` |
| Buddies | `GET /buddies/candidates`, `GET/POST /buddies/requests`, `POST /buddies/requests/:id/accept\|decline`, `DELETE /buddies/requests/:id`, `GET/DELETE /buddies/current`, `GET /buddies/current/workouts/:id` |
| Notifications | `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all`, `DELETE /notifications/:id`, `GET/PUT /notifications/settings` |
| Nutrition | `GET /nutrition/search?q=`, `GET /nutrition/day?date=`, `GET /nutrition/week`, `GET/POST/PUT/DELETE /meals/:id` |
| Coach | `GET/POST/DELETE /coach/messages` |
| Admin | `GET /admin/stats`, `GET /admin/users`, `GET/DELETE /admin/users/:id`, `POST /admin/users/:id/suspend\|reactivate` |
| Jobs | `POST /jobs/daily-checks` (needs the `x-job-secret` header) |

## Deploy for free

1. **Database**: use the MongoDB Atlas cluster above. While entities still run on Postgres, also create a free Postgres on Neon (https://neon.tech) and copy its connection string; this step goes away once the Lab 7 migration is finished.
2. **API**: create a Render Web Service from `server/` (build `npm ci`, start `npm start`). Set `MONGO_URI`, `DATABASE_URL` (until the migration is finished), `JWT_SECRET`, `CORS_ORIGIN` (the web app's URL), and optionally `GEMINI_API_KEY` and `ADMIN_EMAIL`.
3. **Web app**: create a Vercel or Netlify project from `client/` (build `npm run build`, output `dist`) and set `VITE_API_URL` to the API's URL. Add a rewrite from `/*` to `/index.html` for client-side routing.
4. **Notifications**: free hosts put the API to sleep, so schedule a daily `POST /api/jobs/daily-checks` call with the `x-job-secret` header, from GitHub Actions or cron-job.org.

## Project structure

```
server/
  src/app.js              Express app and route mounting
  src/routes/             One file per resource (CRUD)
  src/services/           Workout finishing, notifications, food search, coach, daily jobs
  src/lib/                Pure logic: progression rules, streaks, buddy matching, time zones
  src/db/mongo.js         MongoDB connection (Mongoose)
  src/db/migrations/      SQL schema (being replaced by Mongoose models)
  test/                   Vitest + Supertest suites
client/
  src/pages/              One file per screen
  src/components/         Design system (week bar, charts, sheets, forms)
  src/i18n/               English and French
e2e/smoke.cjs             Playwright journey: register to logout
```
