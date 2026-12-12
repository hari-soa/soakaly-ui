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

## Conventions

- Files use snake_case. Each page and component has its own `*_styles.ts` file that holds its class names as `UPPER_SNAKE_CASE` constants.
- Components and functions are declared as `const`.

## Structure

```mermaid
flowchart TD
  MAIN["main.tsx<br/>Entry point, router and auth provider"]
  STYLES["styles/<br/>Global theme: colors, fonts, paper background"]
  APP["app/<br/>Router setup and route table"]
  PAGES["pages/<br/>One folder per page, with its styles"]

  subgraph UI["Interface"]
    direction LR
    LAYOUT["components/layout<br/>App shell: top bar (desktop), tab bar (mobile)"]
    RECIPES_UI["components/recipes<br/>Recipe card, poster, category chips, recipe form"]
    PROFILES_UI["components/profiles<br/>Avatar, follow button, user rows"]
    UI_KIT["components/ui<br/>Buttons and form fields"]
    ICONS["components/icons<br/>Inline SVG icons"]
  end

  subgraph FEATURES["features/"]
    direction LR
    AUTH["auth<br/>Auth context, Google and Apple sign in, username rules"]
    RECIPES["recipes<br/>Recipe stores (device and API), form state, image tools, library hook"]
    AI["ai<br/>AI draft API client, import file rules"]
    PROFILES["profiles<br/>Profile API client, account settings form"]
    SEARCH["search<br/>Search API client, paged search hook"]
    SHARING["sharing<br/>Sharing API client, share sheet"]
  end

  HOOKS["hooks/<br/>Shared hooks"]
  API["api/<br/>HTTP client, errors, types, stored session token"]
  CONFIG["config/<br/>Environment values"]
  TESTS["tests/<br/>Unit tests"]

  MAIN --> APP
  MAIN --> STYLES
  MAIN --> AUTH
  APP --> PAGES
  PAGES --> UI
  PAGES --> FEATURES
  PAGES --> HOOKS
  UI <--> FEATURES
  FEATURES --> HOOKS
  FEATURES --> API
  API --> CONFIG
  TESTS -. covers .-> PAGES
  TESTS -. covers .-> FEATURES
  TESTS -. covers .-> API
```

## Features

- App foundation: responsive shell with a bottom tab bar on phones and a top bar on desktop, notebook theme, typed API client with error handling and bearer token support.
- Authentication: sign in with Google or Apple (identity scripts load on demand), registration with a unique username checked live while typing, private name and birth date, session kept in the browser and cleared when the API answers `401`. Using the app without an account is possible; recipes then stay on the device.
- Recipe library: recipes are shown as portrait posters, filtered by category and by a text search on titles and ingredients, with paging. Each recipe has a picture, servings, preparation time, ingredients and steps, and can be created, edited and deleted. Without an account recipes live in the browser (pictures are resized first); with an account they use the API. After signing in, recipes saved on the device can be moved to the account in one click. Public recipes can be copied into your own notebook.
- AI recipe import: write a recipe from a web link, a YouTube link, a pasted text, a photo, a text file or a video. The AI answers with a draft that opens in the editor to be checked before saving. Big photos are shrunk before upload and files are limited to 30 MB. It works without an account.
- Profiles and follows: Instagram style profile with avatar (white silhouette by default), recipe, follower and following counts, recipe grid, follow and unfollow, and follower and following lists. The settings page edits the public profile (username checked live, profile name, photo) and the private details (first name, last name, birth date), and can delete the account.
- Search: find public recipes by title or ingredient (with category filters) and cooks by username or name, with paging and a shareable url.
- Sharing: from a recipe, share with one or several cooks by username (and stop sharing), or create an external link that anyone can open without an account and turn it off at any time. Recipes that others shared appear in the Shared tab, and the link opens on its own read only page.
