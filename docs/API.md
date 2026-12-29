# UISNIP REST API Documentation

Base URL: `http://localhost:3000/api`

## Public Endpoints (`/api/public`)

Defined in `backend/src/routes/public/index.js`. All component uploads are restricted to the Admin API.

### 1. Categories
- **`GET /api/public/categories`**: List all categories ordered by `display_order`, including published component counts.

### 2. Components
- **`GET /api/public/components`**: List published components (`status = 'published'`), ordered newest first (`id DESC`).
  - Optional query parameters:
    - `category`: Filter by category slug or ID
    - `search`: Keyword search across name, description, and tags
    - `tag`: Filter by specific tag
    - `featured`: Pass `true` to return only featured components (`is_featured = TRUE`)
    - `limit`: Maximum number of components to return
- **`GET /api/public/components/:idOrSlug`**: Retrieve a single component by numeric ID or slug.
- **`POST /api/public/components/:id/like`**: Increment the `likes` counter for a component.

---

## Admin Endpoints (`/api/admin`)

Defined in `backend/src/routes/admin/index.js`. All endpoints except `POST /api/admin/login` are protected by `requireAdminAuth` and require an `Authorization: Bearer <token>` header.

### 1. Authentication & Dashboard
- **`POST /api/admin/login`**: Validate admin email/password against the `admins` table (scrypt hash verification) and return an HMAC-SHA256 signed session token.
- **`PUT /api/admin/password`**: Verify the current admin password and update `admins.password_hash` with a salted `scrypt` hash.
- **`GET /api/admin/dashboard`**: Returns aggregate counts (`totalComponents`, `totalCategories`, `published`, `drafts`, `featured`) and the 5 most recent components.

### 2. Component Management
- **`GET /api/admin/components`**: List all components (published and draft).
  - Optional query parameters: `category`, `search`, `status`, `featured` (`true` / `false`).
- **`GET /api/admin/components/:id`**: Retrieve a single component by ID for editing.
- **`POST /api/admin/components`**: Create a new component (`name`, `category_id`, `description`, `html_code`, `css_code`, `js_code`, `tags`, `variables`, `status`, `preview_bg`, `is_featured`).
- **`PUT /api/admin/components/:id`**: Update an existing component (supports partial updates including toggling `is_featured`).
- **`DELETE /api/admin/components/:id`**: Delete a component by ID.

### 3. Category Management
- **`GET /api/admin/categories`**: List all categories with component counts.
- **`POST /api/admin/categories`**: Create a new category (`name`, `icon`, `description`, `display_order`).
- **`PUT /api/admin/categories/:id`**: Update a category.
- **`DELETE /api/admin/categories/:id`**: Delete a category by ID.
