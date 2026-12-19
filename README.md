# TeamFlow — Clarity Under Pressure

Project management web application for **"Clarity Under Pressure: Co-Designing Plain-Language Tools for Engineering Incident Communication"** (Acropolis Institute of Technology and Research, Indore · Industry Partner: Supersourcing, Indore).

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Recharts, Lucide React
- **Backend:** Supabase (PostgreSQL, Auth, Row Level Security)
- **Testing:** Vitest, Testing Library

## Local Development

```bash
npm install
npm run dev
```

Without a `.env` file, TeamFlow runs in **Local Demo Mode** using browser `localStorage` so you can immediately test all 14 preconfigured profiles (Sarthak Choukse & Pranjal Rai as Project Leads, plus 12 technical members across Team 1 and Team 2), the 12-month 5-phase roadmap, and the 30-day execution tasks. Local Demo Mode is browser-only and is not shared across users.

## Connecting Supabase (Shared Persistence & Real Auth)

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Run the SQL files in order in the Supabase **SQL Editor**:
   - [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) (17 normalized tables + indexes + triggers)
   - [`supabase/migrations/002_rls_policies.sql`](supabase/migrations/002_rls_policies.sql) (Row Level Security policies)
   - [`supabase/seed.sql`](supabase/seed.sql) (14 member records, 2 teams, project settings, 5 phases)
3. Invite team members in **Authentication -> Users** and link each user's `auth.users.id` to `profiles.auth_user_id`.
4. Copy `.env.example` to `.env` and set:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
5. Deploy frontend to **Vercel**:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables.

## Scripts
- `npm run dev` — Start Vite dev server
- `npm run build` — Type-check (`tsc -b`) and build production bundle
- `npm test` — Run Vitest test suite
- `npm run lint` — Run `oxlint`
