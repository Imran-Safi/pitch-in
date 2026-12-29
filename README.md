# Pitch In

Volunteer sign-up for community events. Organizers post an event and the slots they need filled; volunteers pick a
shift, cancel if plans change, and see all their shifts in one place.

![Home page with upcoming events](docs/screenshots/home.jpg)

## What it does

- **Organizers** post single-day events with volunteer slots ("Setup, 5–6:30 PM, 6 people") and can delete their
  own events.
- **Volunteers** browse upcoming events, see how many spots are left, sign up for a slot, cancel, and keep track of
  their shifts on a **My shifts** page. They can't take two shifts that overlap, and **Add to calendar**
  downloads a shift as an `.ics` file for any calendar app.
- **Organizers see who signed up** for each slot of their own events, with a link to email them (Bcc, so
  volunteers don't see each other's addresses).
- **A slot is never overbooked**, even when several people take the last spot at the same moment.

| Event page (volunteer)                               | My shifts                                         |
| ---------------------------------------------------- | ------------------------------------------------- |
| ![Event page with slots](docs/screenshots/event.jpg) | ![My shifts page](docs/screenshots/my-shifts.jpg) |

<details>
<summary>New event form (organizer)</summary>

![New event form with two slots](docs/screenshots/new-event.jpg)

</details>

## Stack

| Area   | Tools                                                                            |
| ------ | -------------------------------------------------------------------------------- |
| API    | NestJS 12, TypeORM 1, PostgreSQL 17                                              |
| Web    | React 19, Vite 8, Chakra UI 3, TanStack Query 5, React Router 8, React Hook Form |
| Shared | Zod 4 schemas used by both the API and the web app (`packages/shared`)           |
| Checks | Vitest, Testing Library, Supertest, oxlint, Prettier, GitHub Actions             |

## Design notes

**No overbooking.** Two volunteers can both see "1 spot left" and press Sign up together. Each sign-up runs in a
transaction that first locks the slot's row (`SELECT … FOR UPDATE`), then counts existing sign-ups against the
slot's capacity. Sign-ups for the same slot therefore run one after another, while sign-ups for different slots
don't wait on each other. An end-to-end test sends 10 simultaneous sign-ups to a 3-person slot and expects exactly 3
to succeed; with the lock removed, that test fails because the slot gets overbooked.
See [`signups.service.ts`](apps/api/src/signups/signups.service.ts).

**No overlapping shifts.** The slot lock doesn't help when one volunteer double-clicks two overlapping slots:
those are two different rows. So each sign-up first locks the volunteer's own row (`FOR NO KEY UPDATE`, which
doesn't block unrelated inserts such as a new session), then the slot. One person's sign-ups therefore run one
at a time, and every sign-up takes the locks in the same order, so two can't deadlock waiting on each other. As
with overbooking, there's a concurrency test that fails without the lock.

**Sessions, not JWTs.** Signing in creates a random token stored in an `HttpOnly`, `SameSite=Lax` cookie. The
database keeps only a SHA-256 hash of it, so signing out really ends the session and a leaked database can't be
used to sign in. Passwords are hashed with argon2id using Node's built-in `crypto`, with OWASP's recommended
settings stored alongside each hash.

**One set of validation rules.** The Zod schemas in `packages/shared` validate request bodies in the API (through
NestJS's Standard Schema pipe) and drive the forms in the web app. The new event form runs the same cross-field
rules as the API, such as "a slot must fit within the event", and shows each error under the input it belongs to.

**The database guards its own data.** Check constraints reject end times before start times and zero-capacity
slots, and unique constraints reject duplicate emails and double sign-ups, even if a request gets past the API.

**Times** are stored in UTC and shown in each viewer's own time zone and locale. Calendar files are written by
hand in [`ics.ts`](apps/api/src/calendar/ics.ts) (RFC 5545: CRLF line endings, escaped text, lines folded at 75
bytes without splitting a character), with unit tests for each rule.

## Project layout

```
apps/api         NestJS API: auth, events, sign-ups, migrations, end-to-end tests
apps/web         React app: pages, forms, query hooks, component tests
packages/shared  Zod schemas and types shared by both
scripts          Demo data seeding
```

## Run locally

Requires Node 24.7 or newer (for the built-in argon2) and Docker.

```sh
cp .env.example .env
npm install
npm run dev     # PostgreSQL in Docker, API on :3000, web app on http://localhost:5173
npm run seed    # in a second terminal: demo events, organizers and volunteers
```

The seed creates `demo.organizer@example.com` and `demo.volunteer@example.com`, both with the password
`pitchin-demo-2026`. They are local demo accounts only.

## Tests

```sh
npm run typecheck
npm run lint
npm test            # unit and component tests
npm run test:e2e    # API end-to-end tests against a real PostgreSQL database
```

The end-to-end tests start the full NestJS app against a fresh test database and cover sign-up and sessions, role
checks, event validation, overlapping shifts, concurrent sign-ups, and cancelling.

## Next up

- Email reminders
- A hosted demo

## License

[MIT](LICENSE)
