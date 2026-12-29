# UISNIP Architecture

UISNIP is a dynamic UI component library, live playground, and interactive list builder powered by Node.js, Express, and PostgreSQL.

## Project Structure

- `landing/` (Public Frontend)
  - `index.html` — Landing page with hero search and latest published components
  - `components.html` — Component catalog with category filter pills and live previews
  - `component.html` — Component detail page with real-time Playground and HTML/CSS copy
  - `lists.html` — Interactive List Builder (`<ul>`, `<ol>`, `<dl>/<dt>/<dd>`)
  - `login.html` — Admin login page
  - `assets/`
    - `icons/`
    - `images/`
    - `logos/`
      - `favicon.svg`
  - `css/`
    - `variables.css`
    - `main.css`
    - `navbar.css`
    - `hero.css`
    - `components.css`
    - `component-detail.css`
    - `auth.css`
    - `responsive.css`
  - `js/`
    - `api.js` — Public & login API client
    - `main.js` — Landing page search & dynamic components loader
    - `navbar.js` — Dropdown navigation logic
    - `components.js` — Catalog filtering & category sidebar
    - `component-detail.js` — Dynamic Playground & code highlighting
    - `list-builder.js` — Custom list generator (`ul`, `ol`, `dl`) & clipboard copy
    - `auth.js` — Admin login submission & token storage

- `admin/` (Protected Admin Panel)
  - `components.html` — Dashboard stats, component table, search/filters, featured toggle
  - `add-component.html` — Create & publish custom components with live preview and templates
  - `edit-component.html` — Edit existing components
  - `categories.html` — Create & delete component categories
  - `css/`
    - `layout.css`
    - `sidebar.css`
    - `forms.css`
  - `js/`
    - `api.js` — Admin API client with Bearer token auth, session guard, and Change Password modal
    - `components.js` — Component list table, filters, featured toggle, delete
    - `component-editor.js` — Two-way synced HTML/CSS editor & live preview
    - `categories.js` — Category management controller

- `backend/` (Express Server & PostgreSQL)
  - `src/`
    - `server.js` — HTTP server entrypoint (port `3000`)
    - `app.js` — Express setup, CORS, static file serving (`/landing`, `/admin`), API mounting, error handler
    - `config/`
      - `env.js` — Environment variables & PostgreSQL connection config
      - `database.js` — `pg` connection pool and query helper
    - `database/`
      - `init.js` — Applies schema, migrates columns, seeds initial categories, components, and admin user
    - `routes/`
      - `public/index.js` — Read-only public component/category routes and like endpoint
      - `admin/index.js` — Admin login (`POST /api/admin/login`), `requireAdminAuth` HMAC token check, and CRUD routes
    - `utils/`
      - `password.js` — Salted `scrypt` password hashing & verification
      - `slug.js` — URL slug generator
  - `database/`
    - `schema.sql` — PostgreSQL table definitions (`categories`, `components`, `admins`)
  - `package.json`
  - `.env` / `.env.example`

- `docs/`
  - `API.md` — REST API endpoints reference
  - `DATABASE.md` — PostgreSQL schema reference

- `.gitignore`
- `ARCHITECTURE.md`
