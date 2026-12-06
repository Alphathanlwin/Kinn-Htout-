# Kinn Htout — Smart Community Issue Report System (SCIRS)

A full-stack civic issue reporting platform. Citizens submit geotagged reports with photos, government staff triage and resolve them by department, and administrators oversee the whole pipeline through dashboards, approvals and audit trails.

**Course:** CST-4105 Enterprise Applications Development using Java — Keystone Project
**Team:** Section-C, Group-II — University of Information Technology, Yangon

## Repository layout

```
Kinn-Htout-/
├── frontend/               React + Vite SPA (citizen, staff, admin screens)
│   ├── src/                app code — features, components, routes, services
│   ├── public/             static assets
│   └── ref-img/            UI reference screenshots
├── backend/                Spring Boot REST API (com.uit.scirs)
│   ├── pom.xml
│   ├── Dockerfile
│   └── src/                main + test, organised package-by-feature
├── context-kit/            Source-of-truth design docs (architecture, schema, API, standards)
├── docs/
│   ├── design/             UI design assets — CIRS.pen, DESIGN.md
│   ├── postman/            API collection
│   └── *.md, *.sql         test cases, bug log, seed and rollback scripts
├── render.yaml             Render blueprint for backend deployment
├── CLAUDE.md               AI session instructions
└── AGENTS.md               Context-kit master index
```

Each application owns its toolchain and detailed notes: see `backend/README.md` for API behaviour, configuration and design trade-offs; frontend scripts are listed in `frontend/package.json`.

## Stack

| | Frontend | Backend |
|---|---|---|
| Framework | React 18, Vite 6 | Java 21, Spring Boot 3.3 |
| UI | Tailwind CSS, shadcn/ui (Radix), Recharts | — |
| Data | Axios, Leaflet / react-leaflet | PostgreSQL (Supabase), Spring Data JPA |
| Security | JWT in localStorage, RBAC routes | Spring Security, JWT, BCrypt, `@PreAuthorize` |
| Tests | Vitest + Testing Library | JUnit 5, Mockito, H2 |
| Build | npm | Maven wrapper (`mvnw`) |
| Deploy | Vercel (`frontend/vercel.json`) | Docker → Render (`render.yaml`) |

## Run locally

Prerequisites: Node 20+, npm, Java 21. Maven is included via the wrapper.

```bash
# Terminal 1 — API on http://localhost:8080 (dev profile, offline H2)
cd backend
./mvnw spring-boot:run          # Windows: .\mvnw.cmd spring-boot:run
./mvnw test

# Terminal 2 — SPA on http://localhost:5173
cd frontend
npm install
npm run dev                     # /api is proxied to http://localhost:8080
npm run build
npm test
```

The `dev` profile is fully offline and seeds demo data by default. Seeded admin login: `admin@scirs.gov` / `Admin@12345` (development only — change before deploying). Full configuration, environment variables and credentials are in `backend/README.md`.

Override the API target with `VITE_API_BASE_URL` in `frontend/.env.local` (git-ignored). Backend secrets belong in `backend/src/main/resources/application-local.properties` (git-ignored).

## API

Swagger UI is provided by springdoc OpenAPI (`backend/src/main/java/com/uit/scirs/common/config/OpenApiConfig.java`). The Postman collection is at `docs/postman/SCIRS.postman_collection.json`.

## Workflow and roles

Reports move through `PENDING_APPROVAL → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED`, with reject and re-open paths. Roles are `ADMIN`, `STAFF` and `CITIZEN`.

## Documentation

- `context-kit/project-overview.md` — scope, actors, decisions
- `context-kit/architecture.md` — layers and data flow
- `context-kit/database-schema.md` — entities, relationships, enums
- `context-kit/api-standards.md` — endpoint and response conventions
- `context-kit/code-standards.md`, `context-kit/ui-rules.md` — implementation rules
- `docs/test-cases.md`, `docs/bug-log.md` — QA evidence
- `docs/design/CIRS.pen` — UI design file for Pencil
