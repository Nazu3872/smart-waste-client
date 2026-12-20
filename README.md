<p align="center">
  <img src="docs/logo-banner.png" alt="SmartWaste" width="720" />
</p>

# SmartWaste — Client

The Next.js frontend for **SmartWaste**, a smart waste collection and recycling platform. Customers book doorstep pickups and pay online, operators schedule/collect/process waste, and admins manage categories, areas, recycling centers, operators and every request.

This app talks to the companion API in the [`smart-waste-server`](https://github.com/Nazu3872/smart-waste-server) repository.

## Live links

| Service | URL |
| --- | --- |
| Frontend (Vercel) | https://smart-waste-client.vercel.app |
| Backend API (Vercel) | https://smart-waste-server-rouge.vercel.app |
| Server repository | https://github.com/Nazu3872/smart-waste-server |

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@smartwaste.com` | `Admin@12345` |
| Operator | `operator@smartwaste.com` | `Demo@12345` |
| Operator 2 | `operator2@smartwaste.com` | `Demo@12345` |
| Customer | `customer@smartwaste.com` | `Demo@12345` |
| Customer 2 | `customer2@smartwaste.com` | `Demo@12345` |

The admin is created by `npm run seed:admin` in the server repo; operator and customer accounts come from `npm run seed:demo`. Admin credentials follow the server's `ADMIN_EMAIL` / `ADMIN_PASSWORD` variables.

## Routes

| Area | Paths |
| --- | --- |
| Public | `/`, `/about`, `/services`, `/waste-categories`, `/credits` (`/live-chat` opens the chat on the home page) |
| Auth | `/login`, `/register` |
| Customer | `/dashboard`, `/dashboard/request-pickup`, `/dashboard/requests`, `/dashboard/requests/[id]`, `/dashboard/payments`, `/dashboard/payments/result`, `/dashboard/assistant`, `/dashboard/profile` |
| Operator | `/operator/dashboard`, `/operator/requests`, `/operator/requests/[id]`, `/operator/recycling`, `/operator/recycling/[id]`, `/operator/profile` |
| Admin | `/admin/dashboard`, `/admin/categories`, `/admin/operators`, `/admin/areas`, `/admin/recycling-centers`, `/admin/requests`, `/admin/requests/[id]` |

Signing in redirects each role to its home: customer → `/dashboard`, operator → `/operator/dashboard`, admin → `/admin/dashboard`. Signed-in users who open `/login` or `/register` are redirected straight to their role dashboard.

## Features

**Public** - hero with live platform stats, dynamic waste categories, why-choose-us, a five-step "how it works", recycling awareness, eco tips and FAQ. A round **EcoBot chat** launcher floats at the bottom-right of every page (hidden on the full-page assistant); clicking it opens a Messenger-style chat popup right on the same page, with suggestion chips, a start-over button and conversation history kept for the browser tab. It works without signing in and calls the public Gemini-powered AI endpoint. About, Services (pricing from active categories) and Waste Categories (details modal with accepted examples and price/kg plus a Request Pickup shortcut). Email/password registration for customers only, optional Google sign-in, and custom 404 / error / unauthorized / access-denied pages.

**Customer** — dashboard with request, pickup, waste, payment and recycling summaries; a five-step pickup form (area, date and slot, items with estimated weights, optional photo, notes); searchable/filterable/sortable/paginated request list; request detail with a status timeline, cancellation before collection and Pay Now; Stripe Checkout, payment result page, payment history with detail modal; profile management; and the EcoBot Gemini assistant.

**Operator** — dashboard with assigned-work cards, monthly collections, waste-by-category charts and status overview; assigned requests only, with search, filters, sorting and pagination; schedule confirmation; collection recording with actual weight per item, collection date, notes and proof photo; server-calculated final fee confirmation; and recycling processing (recyclable/non-recyclable split per item, optional recycling center, save as pending or processed, then complete once every item is processed).

**Admin** — nine KPI cards, aggregation charts, area-wise performance, recycling-center performance, status and payment distributions; waste category CRUD with ImgBB/Cloudinary image uploads and example chips (used categories deactivate instead of delete); operator management with one-time credential dialog and history-aware deletion; service area and recycling center CRUD with `409`-aware deletion; all requests with advanced search, multi-filter, sorting, pagination, approve + assign, reject, reassign, cancel and guarded delete; in-app notifications.

## Tech stack

- Next.js 16 (App Router, Cache Components) and React 19 with TypeScript
- Tailwind CSS 4 + DaisyUI 5 with a custom `smartwaste` theme
- Better Auth (MongoDB adapter + JWT plugin) with optional Google OAuth
- Recharts, Framer Motion, lucide-react, sonner, date-fns, zod

## Getting started

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev                  # http://localhost:3000
```

### Environment

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/smart-waste?retryWrites=true&w=majority
MONGODB_DB=smart-waste

BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=<generate: npx auth secret>

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
NEXT_PUBLIC_GOOGLE_AUTH=false

NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI`, `MONGODB_DB` | yes | Better Auth MongoDB adapter |
| `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` | yes | Better Auth server and JWT signing |
| `NEXT_PUBLIC_API_URL` | yes | Express API base URL |
| `NEXT_PUBLIC_APP_URL` | yes | Canonical app URL |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional | Google OAuth |
| `NEXT_PUBLIC_GOOGLE_AUTH` | optional | Set `true` to show the Google button |

The client and the server must point at the **same** MongoDB database, because Better Auth writes users and sessions there and the Express API reads them. The client exposes a JWT through `/api/auth/token`; the API client attaches it as `Authorization: Bearer <token>` and retries once on `401`.

## Structure

```
src/
├── app/            # public, auth, customer, operator and admin routes
├── components/     # UI, layout, charts and shared request parts
└── lib/            # auth, API client, types, constants, helpers
public/
└── categories/     # category illustrations
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

## Deployment — Vercel

1. Import this repository with **Root Directory** set to the repo root.
2. Framework preset: Next.js.
3. Add every variable from the environment table; point `NEXT_PUBLIC_API_URL` at the server URL (`https://smart-waste-server-rouge.vercel.app`) and `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` at the client URL (`https://smart-waste-client.vercel.app`).
4. If Google login is enabled, add the production URL to the OAuth authorized origins and redirect URIs.
5. `vercel.json` sets `regions: ["sin1"]` so Next.js server functions (Better Auth API routes) run in Singapore, close to the MongoDB Atlas cluster. Category images in `public/categories/*.jpg` are compressed to 800 px wide (~655 KB total instead of ~2.8 MB).
