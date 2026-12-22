# UISNIP REST API Documentation

Base URL: `http://localhost:3000/api`

## Public Endpoints (`/api/public`)

### 1. Categories
- **`GET /api/public/categories`**: List all categories with published component counts.

### 2. Components
- **`GET /api/public/components`**: List published components.
  - Query parameters:
    - `category`: Filter by category slug or ID
    - `search`: Keyword search across name, description, and tags
    - `tag`: Filter by specific tag
- **`GET /api/public/components/:idOrSlug`**: Retrieve detailed component by ID or slug.
- **`POST /api/public/components/:id/like`**: Increment like count for a component.

---

## Admin Endpoints (`/api/admin`)

All endpoints below except `/api/admin/login` require an `Authorization: Bearer <token>` header from login.

### 1. Authentication & Dashboard
- **`POST /api/admin/login`**: Authenticate administrator.
- **`GET /api/admin/dashboard`**: Returns system statistics (total components, categories, published, drafts) and recent items.

### 2. Component Management
- **`GET /api/admin/components`**: List all components (published and draft).
- **`GET /api/admin/components/:id`**: Get single component for editing.
- **`POST /api/admin/components`**: Create and publish or draft a new custom component.
- **`PUT /api/admin/components/:id`**: Update existing component.
- **`DELETE /api/admin/components/:id`**: Delete component.

### 3. Category Management
- **`GET /api/admin/categories`**: List all categories with component counts.
- **`POST /api/admin/categories`**: Create a new category.
- **`PUT /api/admin/categories/:id`**: Update category.
- **`DELETE /api/admin/categories/:id`**: Delete category.

