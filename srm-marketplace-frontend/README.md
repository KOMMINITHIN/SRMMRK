# SRM Campus Marketplace Frontend

React + Vite frontend for the SRM campus-exclusive marketplace MVP.

## Features Implemented

- Google OAuth login through Supabase
- SRM domain enforcement after login (`@srmist.edu.in`, `@srm.edu.in`)
- Browse listings with search and category filtering
- Create listing with image upload to Supabase Storage (`listing-images` bucket)
- Listing detail view with real-time 1:1 chat (Supabase Realtime)
- Mock transaction page with pending transaction insert
- Responsive custom UI inspired by your design reference

## Prerequisites

- Node.js 18+
- Supabase project with your SQL schema already applied
- Supabase Auth Google provider configured

## Environment Variables

Configured in `.env`:

```env
VITE_SUPABASE_URL=https://dmlsordjmyeqsyhfsvzi.supabase.co
VITE_SUPABASE_ANON_KEY=...
VITE_APP_URL=http://localhost:5123
```

## Supabase Checklist

1. Ensure tables from `backend/schema.sql` exist.
2. Create a public Storage bucket named `listing-images`.
3. Enable Realtime for `messages` table.
4. Keep your site URL and redirect URL set to `http://localhost:5123` in Supabase Auth.
5. Keep RLS policies enabled so users only access allowed data.

## Run Locally

```bash
npm install
npm run dev
```

App URL: `http://localhost:5123`

## Build

```bash
npm run build
```

## Important Behavior

Domain restriction is enforced in frontend right after authentication:

- If email does not end with `@srmist.edu.in` or `@srm.edu.in`, user is signed out immediately.
- Access to listing creation and transaction routes is protected.
