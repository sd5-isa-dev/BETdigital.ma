# BETdigital — Supabase Dashboard Migration Guide

This package contains a complete rewrite of your dashboard (`src/app/(main)/app`),
moving it off Clerk + Prisma/MongoDB onto **Supabase** (Postgres + Auth + Storage),
with full multi-tenant data isolation via Row Level Security.

Everything in this zip has already been:
- **Type-checked** — `npx tsc --noEmit` passes with zero errors across the whole project.
- **Build-tested** — `npx next build` completes successfully and generates all 16 routes.
- **RLS-tested** — the SQL migrations were run against a real Postgres instance with a
  simulated Supabase environment, exercising two separate tenant workspaces to confirm
  data isolation, the invite→accept flow, viewer-role write restrictions, and the
  activity-log triggers.

## 1. How to apply this

All paths below are relative to your repo root (`BETdigital.ma/`). This zip mirrors
that structure exactly — you can extract it directly over your project, or copy files
one by one. **This replaces your existing `src/app/(main)/app` dashboard, your auth
system, and your database layer.** Back up or commit your current state first.

```
unzip betdigital-supabase-migration.zip -d /path/to/BETdigital.ma
```

Then delete the two things this migration replaces, if they still exist:
```
rm -rf prisma/
rm -f src/lib/prisma.ts
rm -f pnpm-lock.yaml   # package.json now uses npm; delete the old lockfile
```

## 2. What changed, file by file

### New — database (Supabase)
| File | Purpose |
|---|---|
| `supabase/migrations/0001_schema.sql` | All tables: workspaces, members, invitations, projects, tasks, documents, plans, partners, activity log. Run first. |
| `supabase/migrations/0002_functions_and_rls.sql` | RLS policies, security-definer RPCs (`create_workspace_with_owner`, `invite_member`, `accept_pending_invitations`, `revoke_invitation`), activity-log triggers, storage bucket policies. Run second. |
| `supabase/migrations/0003_views.sql` | `project_stats` reporting view. Run third. |

### New — Supabase client/auth plumbing
| File | Purpose |
|---|---|
| `src/lib/supabase/client.ts` | Browser Supabase client. |
| `src/lib/supabase/server.ts` | Server Supabase client (Server Components / Actions). |
| `src/lib/supabase/admin.ts` | Service-role client — server-only, used to send real invite emails. |
| `src/lib/supabase/middleware.ts` | Session refresh + route protection logic. |
| `src/middleware.ts` *(replaces Clerk's)* | Root middleware wiring the above in. |
| `src/lib/workspace.ts` | Resolves the signed-in user's workspace + membership. |
| `src/app/auth/callback/route.ts` *(replaces `callback/page.tsx`)* | Exchanges the Supabase auth code for a session; auto-joins invited workspaces or creates one. |
| `src/app/onboarding/page.tsx` | Fallback screen if a user somehow has no workspace yet. |

### New — data access & mutations
| Folder | Purpose |
|---|---|
| `src/lib/data/*.ts` | Read queries per domain (dashboard, team, projects, tasks, documents, plans, partners, activity, storage). |
| `src/lib/actions/*.ts` | Server Actions: auth, workspace settings, invite/manage members, create projects/tasks, upload documents/plans to Supabase Storage, star plans, manage partners. |
| `src/types/index.ts` | Shared TypeScript types mirroring the schema. |
| `src/lib/format.ts` | French date/size/number formatting helpers. |

### New — UI (dashboard)
`src/components/dashboard/*` — sidebar, navbar, stat cards, badges, file icons,
pagination, storage donut chart, activity feed, all dialogs (invite member, new
project, new task, upload, new partner), and the interactive row components
(task status select, plan star toggle, member/document row menus).

`src/app/(main)/app/*` — every page rewritten:
`page.tsx` (dashboard home), `projects/page.tsx` + `projects/[projectId]/page.tsx`,
`plans/page.tsx`, `tasks/page.tsx`, `documents/page.tsx`, `team/page.tsx`,
`partners/page.tsx`, `settings/page.tsx`, and `layout.tsx` (now resolves the
workspace server-side instead of just rendering static chrome).

### Modified — Clerk removal
| File | Change |
|---|---|
| `package.json` | Removed `@clerk/nextjs`, `@prisma/client`, `prisma`; added `@supabase/ssr`, `@supabase/supabase-js`; bumped `next` to `14.2.35` (patches a known middleware security issue in 14.2.6). |
| `.env.example` | Clerk/Mongo vars removed, Supabase vars added. |
| `src/components/global/providers.tsx` | No longer wraps `ClerkProvider`. |
| `src/components/marketing/navbar.tsx` | Uses `useSupabaseUser()` instead of Clerk's `useClerk()`. |
| `src/components/auth/signin-form.tsx`, `signup-form.tsx` | Rewritten for Supabase email/password auth (+ optional Google OAuth button, off by default until you enable Google in Supabase Auth settings). |
| `src/schema/signin-schema.ts`, `signup-schema.ts` | Sign-up now also collects full name + company name (used to create the workspace). |
| `src/constants/links.ts` | Sidebar nav now points at the new BETdigital sections instead of the old marketing-dashboard placeholders. |
| `src/hooks/index.ts` | Exports the new `useSupabaseUser` hook. |

### Deleted
`prisma/schema.prisma`, `src/lib/prisma.ts`, `src/app/auth/callback/page.tsx` (replaced
by `route.ts`), `src/app/auth/signup/sso-callback/page.tsx` (Clerk-only), `pnpm-lock.yaml`,
`src/constants/dashboard.ts` (old fake marketing-dashboard data).

## 3. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com) if you haven't already.
2. In **SQL Editor**, run the three files in `supabase/migrations/` **in order**
   (0001 → 0002 → 0003). Each is idempotent-safe to inspect before running, but not
   safe to re-run blindly on a project that already has this schema.
3. In **Authentication → Providers**, email/password is on by default — nothing to do.
   If you want the Google button in the sign-in form to work, enable the Google
   provider there (no code changes needed either way).
4. In **Authentication → Email Templates**, point the confirmation/invite/reset links
   at your real domain once you deploy (they default to the Supabase project URL).
5. Copy `.env.example` to `.env.local` and fill in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=          # Settings → API
   NEXT_PUBLIC_SUPABASE_ANON_KEY=     # Settings → API
   SUPABASE_SERVICE_ROLE_KEY=         # Settings → API — server-only, keep secret
   NEXT_PUBLIC_SITE_URL=              # e.g. https://app.betdigital.ma
   ```

## 4. Install and seed demo data

```bash
npm install
npm run seed
```

`scripts/seed.mjs` creates:
- 8 team members (matching the people in your screenshots) + 1 pending invitation,
  all under one shared demo password it prints at the end.
- 5 projects (Construction Immeuble R+5, Villa Moderne, Bureau Administratif,
  Infrastructure Routière, Hangar Industriel) with realistic progress/staffing.
- 10 tasks, 10 documents, 8 plans, 4 partners.
- The activity feed populates itself automatically via database triggers — you don't
  seed it directly.

It's safe to re-run: if a workspace named "betdigital" already exists, it exits
without creating duplicates.

**One honest note:** your mockup shows static numbers like "156 documents" and
"128 plans" — that was AI-generated placeholder text in the design mock. The seed
creates a smaller, real dataset, and every stat card on the live dashboard reads the
actual count from the database. That's the correct way to build this — a stat card
that doesn't match your real row count would be worse than one that's honest but
smaller.

Documents/plans from the seed script have no attached binary file (there was nothing
real to upload) — their download buttons show a friendly "no file for this demo row"
message. Anything you upload through the app itself (the "Ajouter un document" /
"Ajouter un plan" dialogs) uploads a real file to Supabase Storage and downloads
normally.

## 5. Run it

```bash
npm run dev
```

Sign in with any seeded email (e.g. `yassine@betdigital.ma`) and the password printed
by the seed script, or go to `/auth/signup` to create a fresh workspace from scratch.

## 6. Multi-tenant data isolation, in plain terms

Every business table (`projects`, `tasks`, `documents`, `plans`, `partners`,
`workspace_members`, `activity_log`, …) carries a `workspace_id`. Row Level Security
policies — enforced by Postgres itself, not application code — ensure a signed-in user
can only ever `SELECT`/`INSERT`/`UPDATE`/`DELETE` rows belonging to a workspace they're
a member of. This means:

- Every client's data lives in the same database, physically isolated by policy, not
  by convention. Even a bug in application code can't leak one company's projects to
  another — the database itself refuses the query.
- Four roles gate what a member can do: **Admin** (full control, incl. inviting/removing
  people), **Chef de projet** / **Éditeur** (create & edit projects/tasks/documents/plans),
  **Lecteur** (read-only — matches "Viewer" in the UI).
- New team members join automatically the moment they sign in with an invited email —
  no manual approval step, no separate accept-invite page to build or maintain.

## 7. Production readiness checklist

- [ ] Run the 3 migrations on your **production** Supabase project (not just a dev one).
- [ ] Set real env vars in your hosting provider (Vercel, etc.) — never commit `.env.local`.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to your real domain (used in auth email links).
- [ ] Point Supabase's email templates at your domain.
- [ ] Decide on Supabase's storage upload size limit (default 50MB per file on free tier;
      the UI advertises up to 500MB — raise this in Supabase **Storage → Settings** if
      you need larger CAD files, and confirm your plan supports it).
- [ ] Optionally raise `workspaces.storage_limit_gb` per client beyond the default 200GB.
