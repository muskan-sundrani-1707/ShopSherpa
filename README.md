# ShopSherpa — AI-Powered Shopping & Product Intelligence

ShopSherpa is a full-stack multi-vendor e-commerce platform and product intelligence system. It connects **Customers**, **Merchants**, and **Platform Administrators** in one unified application, featuring real-time **AI-powered product recommendations** built with **TF-IDF vectorization and Cosine Similarity**.

---

## Table of Contents

1. [Features Overview](#features-overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Installation & Setup](#installation--setup)
5. [Environment Variables](#environment-variables)
6. [Running the Application](#running-the-application)
7. [Seeding Sample Products](#seeding-sample-products)
8. [API Documentation](#api-documentation)
9. [AI Recommendation Methodology](#ai-recommendation-methodology)
10. [Screenshots](#screenshots)

---

## Features Overview

### Customer Storefront (`/shop`)
- **Modern Storefront & Search:** Hero showcase, quick category chips, keyword search, category filter, sorting (`newest`, `price_asc`, `price_desc`, `name`), and pagination.
- **Product Details & Store Info:** High-resolution product view, live stock status, and verified merchant store contact details.
- **AI Recommended Products:** Content-based recommendations with similarity percentage bars and quick **View** / **Add to Cart** actions.
- **Shopping Cart & Checkout:** Persistent `localStorage` cart with stock-aware quantity steppers, multi-merchant checkout, and atomic stock deduction.
- **OTP-Verified Order Tracking (`/shop/orders`):** Passwordless email OTP verification with a 6-step per-item delivery progress tracker (`Placed` → `Confirmed` → `Processing` → `Shipped` → `Out for Delivery` → `Delivered` / `Cancelled`).

### Merchant Studio (`/`, `/dashboard`)
- **Onboarding & Auth:** Merchant registration and JWT-secured login.
- **Store Profile & Verification:** Profile completion meter and one-click **Submit for Review** workflow.
- **Product Management (`/products`):** Full CRUD (add, edit, deactivate, reactivate) with validation.
- **Bulk CSV Upload (`/upload` & `/upload-history`):** UTF-8 CSV import with intra-CSV and catalog duplicate detection, row-level error reporting, and upload audit history.
- **Delivery & Return Rules (`/rules`):** PIN-code-wise delivery days/charges and return policy management.
- **Order Fulfillment (`/orders`):** Per-item order status updates with transition validation and automatic stock restoration on cancellation.

### Admin Console (`/admin/login`)
- **Platform Analytics (`/admin/dashboard`):** Live counts for registered, under-review, active, inactive, and rejected merchants, plus active products and total orders.
- **Merchant Approval Workflow:** Inspect store details, delivery/return rules, and **Approve** or **Reject** pending applications.
- **Merchant Directory (`/admin/merchants` & `/admin/merchants/:id`):** Search, filter by status, and activate/deactivate stores.

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 19, Vite 8, React Router 7, Axios, Lucide React |
| **Backend** | Python Flask 3.1, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-Bcrypt, Flask-CORS |
| **Database** | PostgreSQL 17 (via Docker) |
| **AI / ML** | scikit-learn (`TfidfVectorizer`, `cosine_similarity`), NumPy, SciPy |
| **Email OTP** | Gmail SMTP (`smtplib`) + `itsdangerous` signed tokens + SHA-256 OTP hashing |

---

## Project Structure

```text
ShopSherpa/
├── docker-compose.yml              # PostgreSQL 17 container configuration
├── products.csv                    # Sample CSV for bulk upload testing
├── backend/
│   ├── .env.example                # Environment variable template
│   ├── requirements.txt            # Python dependencies
│   ├── run.py                      # Flask development server entrypoint
│   ├── create_admin.py             # CLI script to create platform_operator account
│   ├── change_credentials.py       # CLI script to update user email/password
│   ├── seed_catalog.py             # Safe seeder for 50–100 products with photos
│   └── app/
│       ├── __init__.py             # Flask app factory, CORS, blueprints, db.create_all()
│       ├── models.py               # SQLAlchemy models (10 tables)
│       ├── routes/
│       │   ├── admin.py            # Admin auth, stats, approve/reject/status routes
│       │   ├── feed.py             # CSV bulk upload & upload history routes
│       │   ├── merchant.py         # Merchant auth, profile, submit-review, orders
│       │   ├── order.py            # Checkout, OTP request/verify, my-orders routes
│       │   ├── product.py          # Product CRUD, search, details, AI recommendations
│       │   └── rules.py            # Delivery & return rules CRUD
│       └── services/
│           └── recommendation_engine.py  # Cached TF-IDF + Cosine Similarity engine
└── frontend/
    ├── index.html
    ├── package.json
    └── src/
        ├── App.jsx                 # Client routes
        ├── App.css                 # Unified design system stylesheet
        ├── index.css               # CSS custom properties & base resets
        ├── components/             # Reusable UI (Navbars, Sidebars, Cards, Badges)
        ├── pages/                  # Customer, Merchant, and Admin pages
        ├── services/api.js         # Axios instances (merchant/public & adminApi)
        └── utils/cart.js           # Cart & formatting helpers
```

---

## Installation & Setup

### Prerequisites
- **Docker** & **Docker Compose**
- **Python 3.11+** (recommended: `3.15` matching `backend/.venv`)
- **Node.js 18+** and **npm**

### 1. Start PostgreSQL with Docker
```bash
docker compose up -d
```

### 2. Configure Backend Environment
Create `backend/.env` from the example file:
```bash
cp backend/.env.example backend/.env
```
Edit `backend/.env` with your `JWT_SECRET_KEY` and Gmail App Password (required for customer OTP emails).

### 3. Install Backend Dependencies
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 4. Create Platform Admin Account
```bash
cd backend
./.venv/bin/python create_admin.py
```

### 5. Install Frontend Dependencies
```bash
cd frontend
npm install
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | SQLAlchemy PostgreSQL URI (e.g., `postgresql+psycopg://shopsherpa:local_dev_password@localhost:5432/shopsherpa_db`) |
| `JWT_SECRET_KEY` | Yes | Secret key used for Flask-JWT-Extended and `URLSafeTimedSerializer` OTP tokens |
| `MAIL_USERNAME` | For OTP | Gmail address used to send customer verification OTPs |
| `MAIL_APP_PASSWORD` | For OTP | 16-character Gmail App Password |

---

## Running the Application

### Start Backend API (`http://127.0.0.1:5000`)
```bash
cd backend
./.venv/bin/python run.py
```

### Start Frontend Dev Server (`http://localhost:5173`)
```bash
cd frontend
npm run dev
```

### Portal URLs
- **Customer Storefront:** `http://localhost:5173/shop`
- **Merchant Portal (Login / Register):** `http://localhost:5173/`
- **Admin Console:** `http://localhost:5173/admin/login`

---

## Seeding Sample Products

To populate your store with 80–100 real products and verified product photos without deleting existing data:
```bash
cd backend
./.venv/bin/python seed_catalog.py --limit 100
```
To export a CSV file for testing bulk upload via the Merchant UI:
```bash
./.venv/bin/python seed_catalog.py --limit 80 --export-csv ../catalog_80_products.csv
```

---

## API Documentation

Base URL: `http://127.0.0.1:5000/api`

### Merchant Endpoints
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/merchants/register` | Public | Register merchant, user, organization, and initial rules |
| `POST` | `/merchants/login` | Public | Merchant JWT login (`platform_operator` rejected) |
| `GET` | `/merchants/profile` | Merchant JWT | Fetch merchant profile and status |
| `PUT` | `/merchants/profile` | Merchant JWT | Update profile (`registered`/`rejected` → `details_complete`) |
| `POST` | `/merchants/submit-review` | Merchant JWT | Submit completed store for admin approval |
| `GET` | `/merchants/orders` | Merchant JWT | List order items belonging to the merchant |
| `PUT` | `/merchants/orders/<item_id>/status` | Merchant JWT | Update item status (`confirmed`, `processing`, `shipped`, `out_for_delivery`, `delivered`, `cancelled`) |

### Product & AI Recommendation Endpoints
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/products/` | Merchant JWT | Create a new product |
| `GET` | `/products/` | Merchant JWT | List all products for the logged-in merchant |
| `PUT` | `/products/<product_id>` | Merchant JWT | Update product details or active/inactive status |
| `DELETE` | `/products/<product_id>` | Merchant JWT | Soft-deactivate a product |
| `GET` | `/products/search` | Public | Search active products from active merchants (`q`, `category`, `sort`, `page`, `limit`) |
| `GET` | `/products/<product_id>/details` | Public | Get product details + verified store information |
| `GET` | `/products/<product_id>/recommendations` | Public | Get AI-recommended similar products (`limit`, default `6`, max `20`) |

### CSV Feed & Rules Endpoints
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/feeds/upload` | Merchant JWT | Upload UTF-8 CSV (`name`, `category`, `price`, `stock_quantity`, optional `description`, `image_url`) |
| `GET` | `/feeds/history` | Merchant JWT | View past CSV upload summaries |
| `GET/POST` | `/rules/delivery` | Merchant JWT | List or add PIN-code delivery rules |
| `PUT/DELETE` | `/rules/delivery/<rule_id>` | Merchant JWT | Update or delete a delivery rule |
| `GET/POST` | `/rules/return` | Merchant JWT | List or add return policy rules |
| `PUT/DELETE` | `/rules/return/<rule_id>` | Merchant JWT | Update or delete a return rule |

### Customer Order & OTP Endpoints
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/orders/checkout` | Public | Validate & lock stock, place multi-merchant order |
| `POST` | `/orders/request-otp` | Public | Send 6-digit email OTP (5-minute expiry) |
| `POST` | `/orders/verify-otp` | Public | Verify OTP and receive signed 15-minute `verification_token` |
| `GET` | `/orders/my-orders` | Verification Token | Fetch customer order history and per-item tracking status |

### Admin Endpoints
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/admin/login` | Public | Admin login (`role == "platform_operator"`) |
| `GET` | `/admin/dashboard` | Admin JWT | Merchant status counts + platform product/order totals |
| `GET` | `/admin/merchants/pending` | Admin JWT | List merchants with `under_review` status |
| `GET` | `/admin/merchants` | Admin JWT | List all merchants |
| `GET` | `/admin/merchants/<merchant_id>` | Admin JWT | Full merchant profile, rules, and product counts |
| `POST` | `/admin/merchants/<merchant_id>/approve` | Admin JWT | Approve `under_review` merchant (`active`) |
| `POST` | `/admin/merchants/<merchant_id>/reject` | Admin JWT | Reject `under_review` merchant (`rejected`) |
| `PUT` | `/admin/merchants/<merchant_id>/status` | Admin JWT | Toggle merchant between `active` and `inactive` |

---

## AI Recommendation Methodology

ShopSherpa implements a **content-based filtering engine** in `backend/app/services/recommendation_engine.py`:

1. **Catalog Filtering:** Only `active` products belonging to `active` merchants are indexed. Inactive or unapproved sellers are excluded.
2. **Weighted Feature Engineering:** Each product is represented by combining its `name` (weighted 2×), `category` (weighted 2×), and `description` (1×).
3. **TF-IDF Vectorization:** `TfidfVectorizer` converts the corpus into weighted n-gram vectors (`ngram_range=(1, 2)`, `sublinear_tf=True`, English stop-word removal, alphanumeric token pattern).
4. **Cosine Similarity Ranking:** `cosine_similarity` measures the angle between the target product vector and every other active product vector, returning scores in `[0, 1]` sorted descending.
5. **Category Fallback:** If a valid product has sparse text and yields zero positive TF-IDF matches, same-category active products are returned with `match_type: "category_fallback"`.
6. **Thread-Safe Index Caching:** The fitted TF-IDF matrix is cached in memory using a lightweight SQL catalog signature and automatically invalidated whenever products are created/updated/deactivated, CSVs are uploaded, or merchant statuses change.

---

## Screenshots

> Add screenshots from your local demo in `docs/screenshots/` and link them below:

- **Customer Storefront (`/shop`):** `![Customer Storefront](docs/screenshots/storefront.png)`
- **Product Details & AI Recommendations (`/shop/product/:id`):** `![AI Recommendations](docs/screenshots/ai-recommendations.png)`
- **Cart, Checkout & OTP Order Tracker (`/shop/orders`):** `![Order Tracker](docs/screenshots/order-tracker.png)`
- **Merchant Studio Dashboard (`/dashboard`):** `![Merchant Dashboard](docs/screenshots/merchant-dashboard.png)`
- **Admin Console (`/admin/dashboard`):** `![Admin Console](docs/screenshots/admin-console.png)`
