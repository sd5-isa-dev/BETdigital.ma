# BETdigital — Supabase Dashboard + Client Portal Migration Guide

This package rewrites your dashboard (`src/app/(main)/app`) onto **Supabase**
(Postgres + Auth + Storage + Realtime) with full multi-tenant data isolation, and
adds a full **client portal**: your own customers get a separate login where they
submit a project, track it through 5 phases, chat in real time with whichever
technician you assign, and download files your team explicitly shares. As the
workspace admin, you see every client, every project, and every conversation.

Everything in this zip has been:
- **Type-checked** — `npx tsc --noEmit` passes with zero errors.
- **Build-tested** — `npx next build` completes successfully and generates all 21 routes.
- **RLS-tested** — every migration was run against a real Postgres instance with
  simulated tenants (two separate companies, two separate clients) to confirm data
  isolation, the invite/accept flow, chat access rules, and upload permissions. Two
  real bugs were caught and fixed this way before they reached you: a client
  couldn't see their own uploaded file, and a chat-ordering issue in test data.

## 1. How to apply this

All paths are relative to your repo root (`BETdigital.ma/`). Extract this zip
directly over your project — it only contains new and modified files, nothing else
is touched.

```bash
unzip betdigital-supabase-migration.zip -d /path/to/BETdigital.ma
```

Then remove what this replaces, if still present:
```bash
rm -rf prisma/
rm -f src/lib/prisma.ts
rm -f pnpm-lock.yaml
```

## 2. What changed, file by file

### New — the client portal (`/client/*`)

| File | Purpose |
|---|---|
| `supabase/migrations/0004_client_portal.sql` | Adds `phase`, `assigned_technician_id`, `client_notes` to `projects`; new tables `project_clients` (links a client account to their project) and `project_messages` (chat); `visible_to_client` flag on `documents`/`plans`. Run 4th. |
| `supabase/migrations/0005_client_portal_rls.sql` | RLS so a client only ever sees their own project(s) and only files explicitly marked shareable; the `submit_project_request` RPC (how a client creates a project without being a workspace member); chat access rules (client + assigned technician + admin only); a policy letting a client attach their own files to their own project; Realtime enabled for the chat table. Run 5th. |
| `src/app/client/page.tsx` | Public landing page — the 5-step process explainer from your image. |
| `src/app/client/signup/`, `signin/` | Client-only auth. Deliberately separate from `/auth/signup` — a client never creates a company workspace. |
| `src/app/client/dashboard/page.tsx` | A client's list of their own submitted projects, with phase progress. |
| `src/app/client/projects/new/page.tsx` | The project-request form (name, company, cahier des charges). |
| `src/app/client/projects/[projectId]/page.tsx` | Phase tracker, chat with the assigned technician, shared deliverables, and a dropzone to attach their own files. |
| `src/components/client-portal/*` | Client-facing navbar, sign-in/up forms, upload dropzone, download button. |
| `src/components/dashboard/chat-panel.tsx` | Realtime chat — shared between the client page above and the team's new "Discussion" tab. |
| `src/components/dashboard/phase-tracker.tsx` | The 5-step visual tracker (Import → Devis → Production → Revue → Livraison). |
| `src/components/dashboard/assign-technician-select.tsx` | **Admin-only** — pick which technician works a given client project. |
| `src/components/dashboard/phase-select.tsx` | Team control to advance a project's client-facing phase. |
| `src/components/dashboard/visibility-toggle.tsx` | Per-file eye icon — nothing is client-visible until a team member explicitly shares it. |
| `src/constants/phases.ts` | Phase labels + a static VRD deliverables reference checklist (from your second image), shown to technicians as a production guide. |
| `src/lib/data/client-portal.ts`, `messages.ts` | Read queries for the client side. |
| `src/lib/actions/client-auth.ts`, `messages.ts`, `files.ts` | Client sign-up, sending chat messages, generating signed download URLs. |
| `src/lib/workspace.ts` | Adds `requireClientUser()` — the client-side equivalent of the team's `requireWorkspaceContext()`. |

### Modified for the client portal
| File | Change |
|---|---|
| `src/app/(main)/app/projects/[projectId]/page.tsx` | Adds a **Discussion** tab (chat), a **Client** card, an admin-only **Assigner un technicien** control, a phase tracker + selector, and eye-icon visibility toggles on every document/plan row. |
| `src/app/(main)/app/projects/page.tsx` | Client-submitted projects now show their phase and an "Non assigné" flag when no technician is on them yet. |
| `src/lib/data/projects.ts` | `getProjectById` now also returns the owning client + assigned technician; `getProjects` flags which rows are client-submitted. |
| `src/lib/actions/projects.ts` | Adds `submitProjectRequestAction`, `assignTechnicianAction`, `updateProjectPhaseAction`. |
| `src/lib/actions/documents.ts`, `plans.ts` | Adds visibility-toggle actions. |
| `src/app/auth/callback/route.ts` | Skips auto-workspace-creation for the client-portal auth flow. |
| `src/lib/supabase/middleware.ts`, `src/middleware.ts` | Protects `/client/dashboard` and `/client/projects/*`; redirects signed-in clients away from `/client/signin`/`signup`. |
| `next.config.mjs` | Adds `experimental.serverActions.allowedOrigins` — needed if you develop inside Codespaces/Gitpod (their forwarded-URL proxy otherwise triggers "Invalid Server Actions request"). Add your own forwarded domain here if it changes. |
| `scripts/seed.mjs` | Now also creates 2 demo client accounts, links one to a project, assigns a technician, and seeds a short chat thread. |

**How a client's data stays isolated from other clients:** every RLS check is by
*project*, not by workspace — `project_clients` links a client to only the specific
project(s) they submitted, so client A can never see client B's project, files, or
chat, even though both belong to the same BETdigital workspace under the hood.

**One deliberate simplification:** a client's initial file upload happens as a
second step (from their new project's page) rather than bundled into the same click
as project creation — the project has to exist first before a file can attach to
it. Small UX cost, avoids a messier chicken-and-egg upload flow.

### New — database (internal dashboard)
| File | Purpose |
|---|---|
| `supabase/migrations/0001_schema.sql` | Core tables: workspaces, members, invitations, projects, tasks, documents, plans, partners, activity log. Run 1st. |
| `supabase/migrations/0002_functions_and_rls.sql` | RLS policies, security-definer RPCs (`create_workspace_with_owner`, `invite_member`, `accept_pending_invitations`, `revoke_invitation`), activity-log triggers, storage bucket policies. Run 2nd. |
| `supabase/migrations/0003_views.sql` | `project_stats` reporting view. Run 3rd. |

### New — Supabase client/auth plumbing
`src/lib/supabase/{client,server,admin,middleware}.ts`, `src/middleware.ts`,
`src/lib/workspace.ts`, `src/app/auth/callback/route.ts`, `src/app/onboarding/page.tsx`.

### New — data access & mutations (internal dashboard)
`src/lib/data/*.ts` (dashboard, team, projects, tasks, documents, plans, partners,
activity, storage), `src/lib/actions/*.ts` (auth, workspace settings, members,
projects, tasks, documents, plans, partners), `src/types/index.ts`, `src/lib/format.ts`.

### New — UI (internal dashboard)
`src/components/dashboard/*` — sidebar, navbar, stat cards, badges, file icons,
pagination, storage donut, activity feed, all dialogs, interactive row components.
`src/app/(main)/app/*` — every page: dashboard home, projects + detail, plans,
tasks, documents, team, partners, settings.

### Modified — Clerk removal
`package.json` (Clerk/Prisma removed, Supabase added, Next.js bumped to `14.2.35`
patching a known middleware security issue), `.env.example`,
`src/components/global/providers.tsx`, `src/components/marketing/navbar.tsx`,
`src/components/auth/signin-form.tsx`/`signup-form.tsx` (email/password + optional
Google OAuth), `src/schema/signin-schema.ts`/`signup-schema.ts`,
`src/constants/links.ts`, `src/hooks/index.ts`.

### Deleted
`prisma/schema.prisma`, `src/lib/prisma.ts`, `src/app/auth/callback/page.tsx`
(replaced by `route.ts`), `src/app/auth/signup/sso-callback/page.tsx`,
`pnpm-lock.yaml`, `src/constants/dashboard.ts`.

## 3. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com) if you haven't already.
2. In **SQL Editor**, run all five files in `supabase/migrations/` **in numeric
   order** (0001 → 0005). Each is written to run cleanly once, in order, on a fresh
   schema.
3. Email/password auth is on by default — nothing to configure. To enable the
   optional Google button on the sign-in form, turn on the Google provider under
   **Authentication → Providers** (no code changes needed either way).
4. Under **Authentication → Email Templates**, point links at your real domain once
   deployed.
5. Copy `.env.example` to `.env.local` and fill in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=                  # Settings → API
   NEXT_PUBLIC_SUPABASE_ANON_KEY=              # Settings → API
   SUPABASE_SERVICE_ROLE_KEY=                  # Settings → API — server-only, keep secret
   NEXT_PUBLIC_SITE_URL=                       # e.g. https://app.betdigital.ma
   NEXT_PUBLIC_DEFAULT_WORKSPACE_SLUG=betdigital
   ```

## 4. Install and seed demo data

```bash
npm install
npm run seed
```

Creates 8 team members, 1 pending invitation, 2 client-portal demo accounts, 5
projects (one linked to a client with a technician assigned and a sample chat
thread), 10 tasks, 10 documents, 8 plans, and 4 partners — all under one shared demo
password printed at the end. Safe to re-run; it exits without duplicating if a
workspace named "betdigital" already exists.

## 5. Run it

```bash
npm run dev
```

- **Team:** sign in at `/auth/signin` with e.g. `yassine@betdigital.ma`.
- **Client:** sign in at `/client/signin` with e.g. `client.alomrane@example.com` —
  you'll land on a project already in the "Production" phase with an assigned
  technician and an active chat thread.

If you're developing inside GitHub Codespaces or Gitpod and see "Invalid Server
Actions request," add your forwarded domain to the `allowedOrigins` array in
`next.config.mjs`.

## 6. Multi-tenant data isolation, in plain terms

Every business table carries a `workspace_id`, and client-facing tables
(`project_clients`, `project_messages`) additionally scope by `project_id`. Row
Level Security — enforced by Postgres itself, not application code — means:

- A signed-in user can only ever read/write rows they're authorized for. Even a bug
  in application code can't leak one company's or one client's data — the database
  refuses the query outright.
- Four internal roles gate what a team member can do: **Admin** (full control,
  including inviting people and assigning technicians), **Chef de projet** /
  **Éditeur** (create & edit), **Lecteur** (read-only).
- A client is a fully separate account type — never a workspace member, never able
  to see your roster, internal tasks, or unshared files. They see exactly: their own
  project(s), files your team marked visible, and their own chat thread.

## 7. Production readiness checklist

- [ ] Run all 5 migrations on your **production** Supabase project.
- [ ] Set real env vars in your hosting provider — never commit `.env.local`.
- [ ] Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_DEFAULT_WORKSPACE_SLUG` for production.
- [ ] Point Supabase's email templates at your domain.
- [ ] Confirm Supabase's storage upload size limit fits your CAD files (raise it in
      **Storage → Settings** if needed).
- [ ] Decide whether to publicize `/client/signup` directly, or keep client
      onboarding invite-only for now (e.g. share the link only with active customers).
