uisnip/
│
├── landing/
│   ├── index.html
│   ├── components.html
│   ├── component.html
│   ├── login.html
│   │
│   ├── assets/
│   │   ├── images/
│   │   ├── logos/
│   │   └── icons/
│   │
│   ├── css/
│   │   ├── main.css
│   │   ├── variables.css
│   │   ├── navbar.css
│   │   ├── hero.css
│   │   ├── components.css
│   │   ├── component-detail.css
│   │   └── responsive.css
│   │
│   └── js/
│       ├── main.js
│       ├── navbar.js
│       ├── components.js
│       ├── component-detail.js
│       ├── search.js
│       └── api.js
│
│
├── admin/
│   ├── index.html
│   ├── components.html
│   ├── add-component.html
│   ├── edit-component.html
│   ├── categories.html
│   ├── tags.html
│   ├── faq.html
│   ├── settings.html
│   │
│   ├── assets/
│   │   ├── images/
│   │   ├── logos/
│   │   └── icons/
│   │
│   ├── css/
│   │   ├── main.css
│   │   ├── variables.css
│   │   ├── layout.css
│   │   ├── sidebar.css
│   │   ├── topbar.css
│   │   ├── dashboard.css
│   │   ├── components.css
│   │   ├── component-editor.css
│   │   ├── forms.css
│   │   └── responsive.css
│   │
│   └── js/
│       ├── main.js
│       ├── auth.js
│       ├── sidebar.js
│       ├── dashboard.js
│       ├── components.js
│       ├── component-editor.js
│       ├── categories.js
│       ├── tags.js
│       ├── faq.js
│       ├── settings.js
│       └── api.js
│
│
├── backend/
│   ├── src/
│   │   ├── server.js
│   │   ├── app.js
│   │   │
│   │   ├── config/
│   │   │   ├── env.js
│   │   │   └── database.js
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── component.routes.js
│   │   │   ├── category.routes.js
│   │   │   ├── tag.routes.js
│   │   │   ├── faq.routes.js
│   │   │   └── dashboard.routes.js
│   │   │
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── component.controller.js
│   │   │   ├── category.controller.js
│   │   │   ├── tag.controller.js
│   │   │   ├── faq.controller.js
│   │   │   └── dashboard.controller.js
│   │   │
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── component.service.js
│   │   │   ├── category.service.js
│   │   │   ├── tag.service.js
│   │   │   ├── faq.service.js
│   │   │   └── dashboard.service.js
│   │   │
│   │   ├── repositories/
│   │   │   ├── component.repository.js
│   │   │   ├── category.repository.js
│   │   │   ├── tag.repository.js
│   │   │   ├── faq.repository.js
│   │   │   └── admin.repository.js
│   │   │
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js
│   │   │   ├── error.middleware.js
│   │   │   └── validation.middleware.js
│   │   │
│   │   ├── validators/
│   │   │   ├── component.validator.js
│   │   │   ├── category.validator.js
│   │   │   ├── tag.validator.js
│   │   │   └── faq.validator.js
│   │   │
│   │   └── utils/
│   │       ├── response.js
│   │       ├── pagination.js
│   │       └── slug.js
│   │
│   ├── database/
│   │   ├── migrations/
│   │   │   ├── 001_create_admins.sql
│   │   │   ├── 002_create_categories.sql
│   │   │   ├── 003_create_tags.sql
│   │   │   ├── 004_create_components.sql
│   │   │   ├── 005_create_component_variables.sql
│   │   │   ├── 006_create_faqs.sql
│   │   │   └── 007_create_component_tags.sql
│   │   │
│   │   ├── seeds/
│   │   │   ├── admin.seed.sql
│   │   │   ├── categories.seed.sql
│   │   │   └── components.seed.sql
│   │   │
│   │   └── schema.sql
│   │
│   ├── tests/
│   │   ├── auth.test.js
│   │   ├── components.test.js
│   │   └── categories.test.js
│   │
│   ├── package.json
│   └── .env
│
│
├── docs/
│   ├── API.md
│   ├── DATABASE.md
│   └── COMPONENT-SYSTEM.md
│
├── .gitignore
├── README.md
└── package.json