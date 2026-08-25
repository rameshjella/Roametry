# Roametry Frontend

React + TypeScript frontend for the BUILD-03 planning preview vertical slice.

## Available Scripts
- `npm run dev` starts Vite development server (default `http://127.0.0.1:5173`).
- `npm run build` creates a production build.
- `npm run preview` serves the production build locally.
- `npm run test` runs frontend tests.

## Configuration
Copy `.env.example` to `.env` and adjust if needed:

- `VITE_API_BASE_URL` (default `http://127.0.0.1:8000`)

## Notes
- The UI talks only to backend API routes.
- No travel-provider integrations are included in BUILD-03.
