# UISNIP PostgreSQL Database Schema

## Overview
The UISNIP database runs locally on PostgreSQL (`uisnip`). Schema creation, column migrations, and initial seeding are handled automatically by `backend/src/database/init.js` using `backend/database/schema.sql`.

## Tables

### 1. `categories`
Stores component categories (`Buttons`, `Cards`, `Navigation`, `Inputs`, `Feedback & Loaders`, `Lists`).
- `id`: `SERIAL PRIMARY KEY`
- `name`: `VARCHAR(100) UNIQUE NOT NULL`
- `slug`: `VARCHAR(100) UNIQUE NOT NULL`
- `icon`: `VARCHAR(50) DEFAULT 'category'` (Material Symbol icon name)
- `description`: `TEXT`
- `display_order`: `INT DEFAULT 0`
- `created_at`: `TIMESTAMP WITH TIME ZONE DEFAULT NOW()`
- `updated_at`: `TIMESTAMP WITH TIME ZONE DEFAULT NOW()`

### 2. `components`
Stores reusable UI components with HTML/CSS code, tags, status, home featured flag, and playground control definitions.
- `id`: `SERIAL PRIMARY KEY`
- `name`: `VARCHAR(150) NOT NULL`
- `slug`: `VARCHAR(150) UNIQUE NOT NULL`
- `category_id`: `INT REFERENCES categories(id) ON DELETE SET NULL`
- `description`: `TEXT`
- `html_code`: `TEXT NOT NULL`
- `css_code`: `TEXT NOT NULL`
- `js_code`: `TEXT DEFAULT ''`
- `tags`: `TEXT[] DEFAULT ARRAY[]::TEXT[]`
- `status`: `VARCHAR(20) DEFAULT 'published'` (`published` or `draft`)
- `preview_bg`: `VARCHAR(50) DEFAULT 'default'`
- `variables`: `JSONB DEFAULT '{}'::JSONB` (Dynamic Playground controls schema)
- `is_featured`: `BOOLEAN DEFAULT FALSE` (Controls whether component is highlighted as featured)
- `likes`: `INT DEFAULT 0`
- `created_at`: `TIMESTAMP WITH TIME ZONE DEFAULT NOW()`
- `updated_at`: `TIMESTAMP WITH TIME ZONE DEFAULT NOW()`

### 3. `admins`
Stores administrator accounts (`admin@uisnip.com` seeded by default).
- `id`: `SERIAL PRIMARY KEY`
- `username`: `VARCHAR(50) UNIQUE NOT NULL`
- `email`: `VARCHAR(150) UNIQUE NOT NULL`
- `password_hash`: `VARCHAR(255) NOT NULL`
- `role`: `VARCHAR(20) DEFAULT 'admin'`
- `created_at`: `TIMESTAMP WITH TIME ZONE DEFAULT NOW()`

## Indexes
- `idx_components_category` on `components(category_id)`
- `idx_components_slug` on `components(slug)`
- `idx_categories_slug` on `categories(slug)`
