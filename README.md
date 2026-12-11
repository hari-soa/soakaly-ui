# Soakaly UI

Frontend of Soakaly, a recipe notebook where an AI writes the recipe from a link or a file.

## Stack

- React 19, TypeScript, Vite
- Tailwind CSS 4 with a warm "cook's notebook" theme (light only, responsive)
- React Router
- Vitest and Testing Library

## Getting started

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and fill in the values.
3. Start the API from the `soakaly` repository, then run `npm run dev`. The app listens on `http://localhost:5173`.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | Type-check sources and tests |
| `npm test` | Run the unit tests |

## Environment variables

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Address of the API, `http://localhost:3000` by default |
| `VITE_GOOGLE_CLIENT_ID` | Google client id used for sign in |
| `VITE_APPLE_CLIENT_ID`, `VITE_APPLE_REDIRECT_URI` | Apple service id and redirect url used for sign in |

## Conventions

- Files use snake_case. Each page and component has its own `*_styles.ts` file that holds its class names as `UPPER_SNAKE_CASE` constants.
- Components and functions are declared as `const`.

## Structure

```
src/app/                Router setup and route table
src/api/                HTTP client, API errors and the stored session token
src/components/layout/  App shell with the top bar (desktop) and the tab bar (mobile)
src/components/icons/   Inline SVG icons
src/config/             Environment values
src/pages/              One folder per page, with its styles
src/styles/             Global theme: colors, fonts, paper background
tests/                  Unit tests
```

## Features

- App foundation: responsive shell with a bottom tab bar on phones and a top bar on desktop, notebook theme, typed API client with error handling and bearer token support.
