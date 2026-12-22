# UISNIP PostgreSQL Database Schema

## Overview
The UISNIP database is hosted locally on PostgreSQL (`uisnip`).

## Tables

### 1. `categories`
Stores component categories (e.g. Buttons, Cards, Navigation, Inputs, Feedback & Loaders).
- `id`: SERIAL PRIMARY KEY
- `name`: VARCHAR(100) UNIQUE NOT NULL
- `slug`: VARCHAR(100) UNIQUE NOT NULL
- `icon`: VARCHAR(50) (Material Symbol icon name)
- `description`: TEXT
- `display_order`: INT DEFAULT 0
- `created_at`: TIMESTAMP WITH TIME ZONE DEFAULT NOW()
- `updated_at`: TIMESTAMP WITH TIME ZONE DEFAULT NOW()

### 2. `components`
Stores reusable UI components with HTML, CSS, JS, tags, status, and playground control schema.
- `id`: SERIAL PRIMARY KEY
- `name`: VARCHAR(150) NOT NULL
- `slug`: VARCHAR(150) UNIQUE NOT NULL
- `category_id`: INT REFERENCES categories(id) ON DELETE SET NULL
- `description`: TEXT
- `html_code`: TEXT NOT NULL
- `css_code`: TEXT NOT NULL
- `js_code`: TEXT DEFAULT ''
- `tags`: TEXT[] DEFAULT ARRAY[]::TEXT[]
- `status`: VARCHAR(20) DEFAULT 'published' ('published', 'draft')
- `preview_bg`: VARCHAR(50) DEFAULT 'default'
- `variables`: JSONB (Controls definitions for interactive playground)
- `likes`: INT DEFAULT 0
- `created_at`: TIMESTAMP WITH TIME ZONE DEFAULT NOW()
- `updated_at`: TIMESTAMP WITH TIME ZONE DEFAULT NOW()

### 3. `admins`
Stores administrator accounts.
- `id`: SERIAL PRIMARY KEY
- `username`: VARCHAR(50) UNIQUE NOT NULL
- `email`: VARCHAR(150) UNIQUE NOT NULL
- `password_hash`: VARCHAR(255) NOT NULL
- `role`: VARCHAR(20) DEFAULT 'admin'
- `created_at`: TIMESTAMP WITH TIME ZONE DEFAULT NOW()

