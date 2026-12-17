# ARTORA — Art Collection Explorer

**Discover Art. Explore Stories.**

ARTORA is a digital art museum and REST client built on the official [Art Institute of Chicago Public API](https://api.artic.edu/docs/) and its IIIF Image Service. It lets users explore the museum's collection, search and filter artworks, browse artists and their associated works, and view full artwork details.

This repository contains the complete application on the `main` branch: all feature pages, shared components, API services, automated tests, and the GitHub Actions CI workflow.

---

## Team

| Member | Role | Responsibility |
| --- | --- | --- |
| Alvis | Maintainer + Developer | Homepage, routing, testing infrastructure, CI, PR review & integration |
| Risa | Developer | Artwork Explorer |
| Imelda | Developer | Artist Explorer |
| Nisfa | Developer | Artwork Detail |

## Features & Routes

| Route | Page | Description |
| --- | --- | --- |
| `/` | Homepage | Hero section, featured artworks, and entry points to the explorers |
| `/artworks` | Artwork Explorer | Artwork search, department & category filters, pagination, empty state |
| `/artworks/:id` | Artwork Detail | Full metadata, IIIF detail image, related artworks, error state for invalid IDs |
| `/artists` | Artist Explorer | Artist search, profile drawer with biography, associated artworks |
| `*` | Not Found | Fallback page for unknown routes |

## Tech Stack

- **JavaScript** with **React 19** and **Vite 8**
- **React Router DOM** for routing
- **Axios** as the HTTP client
- **Tailwind CSS v4** (`@tailwindcss/vite`) for styling
- **Lucide React** for icons
- **Oxlint** for linting
- **Vitest**, **React Testing Library**, **jest-dom**, **user-event**, and **jsdom** for automated testing
- **GitHub Actions** for continuous integration

---

## Getting Started

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/alvisdiy/tubes-ppl-kel4.git
cd tubes-ppl-kel4
npm install
```

### 2. Configure Environment Variables

The Art Institute of Chicago API is public and does not require an API key. Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Default `.env` values:

```env
VITE_AIC_API_BASE_URL=/api/aic
VITE_AIC_USER_AGENT=ARTORA (artora@example.com)
```

Requests go through the `/api/aic` and `/api/iiif` proxy routes (`api/aic.js`, `api/iiif.js`, wired up in `vercel.json`) so the browser never calls the AIC API cross-origin. `VITE_AIC_USER_AGENT` is an application identifier header, not a credential; `VITE_*` variables are exposed to the browser and must never hold secrets.

### 3. Start the Development Server

```bash
npm run dev
```

### 4. Test, Lint & Production Build

```bash
npm run test:run   # run the full automated test suite once
npm run lint       # oxlint src
npm run build      # production build
```

---

## Folder Structure

```text
├── .github/workflows/   # GitHub Actions CI (qa.yml)
├── api/                 # Serverless proxies: aic.js (AIC API), iiif.js (IIIF images)
├── public/              # Static public assets
├── src/
│   ├── assets/          # Images and media assets
│   ├── components/      # Shared UI + feature components (home/, artists/, artwork-explorer/)
│   ├── layouts/         # Shared page layout shells (MainLayout)
│   ├── pages/           # Route pages: Home, ArtworkExplorer, ArtworkDetail, ArtistExplorer, NotFound
│   ├── services/
│   │   ├── api.js             # Centralized Axios client (15s timeout, in-memory cache, normalized errors)
│   │   ├── artworkService.js  # fetchArtworks, searchArtworks, fetchArtworkById, fetchRelatedArtworks, fetchCategoryTerms
│   │   └── artistService.js   # searchArtists, fetchArtistById, fetchArtworksByArtist (agents resource)
│   ├── utils/
│   │   └── imageHelper.js     # IIIF image URL builder & HTML stripping utilities
│   ├── App.jsx          # React Router route definitions
│   ├── main.jsx         # React DOM root mount
│   └── index.css        # Tailwind CSS import & ARTORA design tokens
└── tests/
    ├── unit/            # Helper unit tests (artistHelpers, imageHelper)
    ├── integration/     # Service & flow tests (search, filter, detail, artist profile)
    ├── components/      # Page/component tests (home, pagination, detail error state)
    ├── system/          # Routing tests across the whole app
    └── setup.js         # Global test setup (jest-dom matchers, mock reset)
```

## API Layer (`src/services/`)

- **`src/services/api.js`** — Centralized Axios instance (base URL from `VITE_AIC_API_BASE_URL`, default `/api/aic`) with a `15000ms` timeout, lightweight in-memory response caching (5-minute TTL), and normalized error handling.
- **`src/services/artworkService.js`** — Artwork listing, search with department/category filters, detail retrieval by ID, related artworks, and category terms.
- **`src/services/artistService.js`** — Artist search via the `/agents` resource with an `is_artist` filter, artist profiles, and artworks by artist.
- **`src/utils/imageHelper.js`** — Helpers for building IIIF image URLs (`400px` thumbnails and `843px` detail views) and stripping HTML tags from API descriptions.

## Testing & CI

The project ships **11 test cases (TC-01 – TC-11)** implemented as **65 automated tests**, covering component, integration, unit, and system/routing levels. Tests use deterministic mocks and fixtures, so they never depend on the live API. See [`QA_WORKFLOW.md`](./QA_WORKFLOW.md) for the full testing standard.

```bash
npm run test:run
# Test Files  11 passed (11)
#      Tests  65 passed (65)
```

GitHub Actions ([`.github/workflows/qa.yml`](./.github/workflows/qa.yml)) runs on every **push** to `main` and every **pull request** targeting `main` (plus the `qa/test-automation` integration branch). Each run installs dependencies with `npm ci`, then executes the test suite, lint, and production build on Node.js 22.

## Design System

All UI work follows [DESIGN.md](./DESIGN.md) as the single source of truth for colors, typography, spacing, artwork presentation, accessibility, and component specifications.

## Contribution Workflow

1. Pull the latest `main` before starting new work.
2. Create a dedicated branch for your change (e.g., `feature/...`, `qa/...`, `docs/...`).
3. Follow `DESIGN.md` and reuse the shared tokens in `src/index.css` and the API services in `src/services/`.
4. Run `npm run test:run`, `npm run lint`, and `npm run build` before opening a Pull Request into `main`.
5. The Maintainer reviews and merges the Pull Request; CI must pass first.

See [`TEAM_WORKFLOW.md`](./TEAM_WORKFLOW.md) for the team's detailed collaboration rules.
