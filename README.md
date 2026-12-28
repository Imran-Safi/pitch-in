# Pitch In

Volunteer sign-up for community events. Organizers post events with volunteer slots; volunteers sign up, cancel and
add their shifts to a calendar.

> Work in progress.

## Stack

- **API:** NestJS, TypeORM, PostgreSQL
- **Web:** React, Vite, Chakra UI, TanStack Query
- **Shared:** Zod schemas used by both the API and the web app (`packages/shared`)
- **Tooling:** npm workspaces, Vitest, oxlint, Prettier, Docker

## Run locally

Requires Node 22+ and Docker.

```sh
cp .env.example .env
npm install
npm run dev
```

`npm run dev` starts PostgreSQL in Docker, the API on http://localhost:3000 and the web app on
http://localhost:5173.

## Checks

```sh
npm run typecheck
npm run lint
npm test
```
