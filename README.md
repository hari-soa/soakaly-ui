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
| `VITE_GOOGLE_CLIENT_ID` | Google client id used for sign in. Optional: when empty the sign in page shows a note |
| `VITE_APPLE_CLIENT_ID`, `VITE_APPLE_REDIRECT_URI` | Apple service id and redirect url used for sign in. Both are optional and both are needed to show the Apple button: when either is missing the page shows a note and the build and deployment are not affected |

## Installing the app

Open the site in Chrome, Edge or Safari and use the Install button of the top bar, or the install entry of the browser menu (Add to Home Screen on iPhone and iPad). The service worker is registered only in production builds, so the install option appears on the deployed site or on `npm run build && npm run preview`, not in `npm run dev`. After changing the files that must stay available offline, raise the cache name in `public/service_worker.js`.

## Conventions

- Files use snake_case. Each page and component has its own `*_styles.ts` file that holds its class names as `UPPER_SNAKE_CASE` constants.
- Components and functions are declared as `const`.

## Structure

```
soakaly-ui/
├── src/
│   ├── main.tsx                  Entry point
│   ├── app/                      Router setup and route table
│   ├── pages/                    One folder per page, with its styles
│   ├── components/
│   │   ├── layout/               App shell: top bar (desktop), tab bar (mobile)
│   │   ├── ui/                   Buttons and form fields
│   │   ├── icons/                Inline SVG icons
│   │   ├── recipes/              Recipe card, poster, category chips, recipe form
│   │   └── profiles/             Avatar, follow button, user rows
│   ├── features/
│   │   ├── auth/                 Auth context, Google and Apple sign in, username rules
│   │   ├── recipes/              Recipe stores (device and API), form state, image tools, library hook
│   │   ├── ai/                   AI draft API client, import file rules
│   │   ├── profiles/             Profile API client, account settings form
│   │   ├── search/               Search API client, paged search hook
│   │   └── sharing/              Sharing API client, share sheet
│   ├── hooks/                    Shared hooks
│   ├── api/                      HTTP client, API errors, API types, stored session token
│   ├── config/                   Environment values
│   └── styles/                   Global theme: colors, fonts, paper background
└── tests/                        Unit tests
```

## Features

- App foundation: responsive shell with a bottom tab bar on phones and a top bar on desktop, notebook theme, typed API client with error handling and bearer token support.
- Authentication: sign in with Google or Apple (identity scripts load on demand), registration with a unique username checked live while typing, private name and birth date, session kept in the browser and cleared when the API answers `401`. Using the app without an account is possible; recipes then stay on the device.
- Recipe library: recipes are shown as portrait posters, filtered by category and by a text search on titles and ingredients, with paging. Each recipe has a picture, servings, preparation time, ingredients and steps, plus optional notes for tips (shown in their own block, hidden when empty), and can be created, edited and deleted. Without an account recipes live in the browser (pictures are resized first); with an account they use the API. After signing in, recipes saved on the device can be moved to the account in one click. Public recipes can be copied into your own notebook.
- AI recipe import: write a recipe from a web link, a YouTube link, a pasted text, a photo, a text file or a video. The AI answers with a draft that opens in the editor to be checked before saving. Big photos are shrunk before upload and files are limited to 30 MB. It works without an account. After pressing the button, a small dialog asks for the language of the recipe, English or French, and cancels cleanly; the AI then writes the whole recipe in that language whatever the language of the source.
- Profiles and follows: Instagram style profile with avatar (white silhouette by default), recipe, follower and following counts, recipe grid, follow and unfollow, and follower and following lists. The settings page edits the public profile (username checked live, profile name, photo) and the private details (first name, last name, birth date), and can delete the account.
- Search: find public recipes by title or ingredient (with category filters) and cooks by username or name, with paging and a shareable url.
- Web install: the app is installable from the browser (web manifest with icons and shortcuts, service worker that keeps the app shell, scripts, styles and fonts so it opens offline). An Install button appears in the top bar when the browser allows it; on iPhone and iPad it explains Share, then Add to Home Screen. Recipes and account calls always go to the network and are never cached by the service worker.
- Offline reading: signed in cooks keep a copy of their recipes, pictures and profile on the device (refreshed whenever the app is online, erased when signing out or when the session ends), so they can open, search and filter them and see their profile without a connection. A banner tells when the connection is lost. Search, sharing, follows, shared recipes, AI import, sign in and editing the profile need a connection and show a notice or a disabled button instead.
- Offline writing: signed in cooks can create, edit and delete their recipes without a connection. Changes show at once and wait in a queue on the device (a recipe created offline appears right away, can be edited again and cannot be shared until it is sent). When the connection returns they are sent in order, then the copy is refreshed. If a recipe was changed elsewhere after the offline edit, the most recent change wins, so the server version is kept and a message tells how many offline changes were not applied. Changes the server refuses are dropped with the same message. Signing out with unsent changes asks for a confirmation because they would be lost.
- Sharing: from a recipe, share with one or several cooks by username (and stop sharing), or create an external link that anyone can open without an account and turn it off at any time. Recipes that others shared appear in the Shared tab, and the link opens on its own read only page.
