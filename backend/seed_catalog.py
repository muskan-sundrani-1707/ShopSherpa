"""
Safe, non-destructive catalog seeder for ShopSherpa.

Fetches ~80 real products with verified product photos from DummyJSON
(https://dummyjson.com/products), maps categories cleanly to ShopSherpa
categories, converts prices to realistic INR amounts, and inserts them
for an active merchant without deleting or modifying existing rows.

Usage (from backend/ directory with virtualenv active):
    python seed_catalog.py
    python seed_catalog.py --limit 100
    python seed_catalog.py --merchant-id 1
    python seed_catalog.py --export-csv ../catalog_80_products.csv
"""

import argparse
import csv
import json
import sys
import urllib.error
import urllib.request

from app import create_app
from app.models import db, Merchant, Product
from app.services.recommendation_engine import invalidate_recommendation_cache

DUMMYJSON_BASE = "https://dummyjson.com/products"

# Map DummyJSON categories into clean, demo-friendly ShopSherpa categories
CATEGORY_MAP = {
    "smartphones": "Electronics",
    "laptops": "Electronics",
    "tablets": "Electronics",
    "mobile-accessories": "Accessories",
    "mens-watches": "Accessories",
    "womens-watches": "Accessories",
    "sunglasses": "Accessories",
    "womens-bags": "Accessories",
    "womens-jewellery": "Accessories",
    "furniture": "Home",
    "home-decoration": "Home",
    "kitchen-accessories": "Kitchen",
    "mens-shirts": "Fashion",
    "mens-shoes": "Fashion",
    "womens-dresses": "Fashion",
    "womens-shoes": "Fashion",
    "tops": "Fashion",
    "sports-accessories": "Fitness",
    "beauty": "Beauty",
    "fragrances": "Beauty",
    "skin-care": "Beauty",
    "groceries": "Groceries",
    "motorcycle": "Automotive",
    "vehicle": "Automotive",
}

# Prioritized categories for a diverse, impressive e-commerce storefront
TARGET_CATEGORIES = [
    ("smartphones", 10),
    ("laptops", 6),
    ("tablets", 4),
    ("mobile-accessories", 10),
    ("mens-watches", 5),
    ("sunglasses", 5),
    ("womens-bags", 5),
    ("home-decoration", 6),
    ("furniture", 5),
    ("kitchen-accessories", 8),
    ("mens-shirts", 5),
    ("mens-shoes", 5),
    ("sports-accessories", 6),
    ("beauty", 5),
    ("fragrances", 5),
    ("skin-care", 4),
]


def _fetch_json(url, timeout=45, retries=3):
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "ShopSherpa-Catalog-Seeder/1.0"},
    )
    last_err = None
    for attempt in range(1, retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            last_err = exc
            if attempt < retries:
                print(f"[WARN] Attempt {attempt}/{retries} failed ({exc}), retrying...")
    raise last_err


def _usd_to_inr(usd_price):
    """Convert USD catalog price into a realistic INR retail price."""
    raw = max(float(usd_price or 1), 1.0) * 84.0
    if raw < 500:
        return float(max(99, int(round(raw / 10.0) * 10 - 1)))
    if raw < 5000:
        return float(int(round(raw / 50.0) * 50 - 1))
    return float(int(round(raw / 100.0) * 100 - 1))


def fetch_products_catalog(limit=80):
    """Fetch diverse products with verified photos in a single fast request."""
    collected = []
    seen_titles = set()

    # Fetch up to 194 products in ONE request instead of 16 slow category calls
    url = (
        f"{DUMMYJSON_BASE}?limit=194"
        "&select=title,category,price,stock,description,thumbnail,images"
    )
    try:
        payload = _fetch_json(url, timeout=45, retries=3)
        all_items = payload.get("products", [])
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        print(f"[ERROR] Could not fetch catalog from DummyJSON: {exc}")
        return []

    print(f"Downloaded {len(all_items)} products in 1 request. Selecting balanced catalog...")

    # Group by category slug so our storefront looks well-balanced across categories
    by_category = {}
    for item in all_items:
        slug = (item.get("category") or "other").strip().lower()
        by_category.setdefault(slug, []).append(item)

    def _add_item(item, slug):
        title = (item.get("title") or "").strip()[:200]
        if not title:
            return False
        key = title.lower()
        if key in seen_titles:
            return False

        image_url = (
            item.get("thumbnail")
            or (item.get("images") or [None])[0]
            or ""
        ).strip()
        if not image_url.startswith(("http://", "https://")):
            return False

        mapped_category = CATEGORY_MAP.get(slug, slug.title())[:100]
        try:
            stock_qty = max(int(item.get("stock") or 15), 5)
        except (TypeError, ValueError):
            stock_qty = 15

        seen_titles.add(key)
        collected.append({
            "name": title,
            "category": mapped_category,
            "price": _usd_to_inr(item.get("price", 10)),
            "stock_quantity": stock_qty,
            "description": (item.get("description") or "").strip(),
            "image_url": image_url,
        })
        return True

    # Pass 1: Respect prioritized category quotas for a diverse storefront
    for category_slug, quota in TARGET_CATEGORIES:
        if len(collected) >= limit:
            break
        added_here = 0
        for item in by_category.get(category_slug, []):
            if len(collected) >= limit or added_here >= quota:
                break
            if _add_item(item, category_slug):
                added_here += 1

    # Pass 2: Top up from any remaining categories until we hit limit
    if len(collected) < limit:
        for item in all_items:
            if len(collected) >= limit:
                break
            slug = (item.get("category") or "other").strip().lower()
            _add_item(item, slug)

    return collected


def export_csv(products, csv_path):
    fieldnames = ["name", "category", "price", "stock_quantity", "description", "image_url"]
    with open(csv_path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(products)
    print(f"Exported {len(products)} products with photos to {csv_path}")


def seed_into_db(products, merchant_id=None):
    app = create_app()
    with app.app_context():
        if merchant_id is not None:
            merchant = db.session.get(Merchant, merchant_id)
            if not merchant:
                print(f"Error: Merchant ID {merchant_id} not found.")
                sys.exit(1)
        else:
            merchant = (
                Merchant.query.filter_by(status="active")
                .order_by(Merchant.id.asc())
                .first()
            )
            if not merchant:
                merchant = Merchant.query.order_by(Merchant.id.asc()).first()

        if not merchant:
            print("Error: No merchant found in database. Register a merchant first!")
            sys.exit(1)

        if merchant.status != "active":
            print(
                f"[NOTE] Selected merchant '{merchant.trade_name}' (ID {merchant.id}) "
                f"has status '{merchant.status}'. Products will appear on /shop once approved (active)."
            )

        existing_keys = {
            (p.name.strip().lower(), p.category.strip().lower())
            for p in Product.query.filter_by(merchant_id=merchant.id).all()
        }

        added = 0
        skipped = 0

        for row in products:
            key = (row["name"].lower(), row["category"].lower())
            if key in existing_keys:
                skipped += 1
                continue
            existing_keys.add(key)

            db.session.add(
                Product(
                    merchant_id=merchant.id,
                    name=row["name"],
                    category=row["category"],
                    price=row["price"],
                    stock_quantity=row["stock_quantity"],
                    description=row["description"] or None,
                    image_url=row["image_url"],
                    status="active",
                )
            )
            added += 1

        db.session.commit()
        invalidate_recommendation_cache()

        print(f"\nDone! Merchant: {merchant.trade_name} (ID {merchant.id})")
        print(f"  Added:   {added} new products with photos")
        print(f"  Skipped: {skipped} duplicates already in store")
        print("  Existing products were NOT deleted or overwritten.")


def main():
    parser = argparse.ArgumentParser(
        description="Seed 50-100 real products with photos into ShopSherpa."
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=80,
        help="Number of products to fetch (default: 80, recommended: 50-100)",
    )
    parser.add_argument(
        "--merchant-id",
        type=int,
        default=None,
        help="Target merchant ID (defaults to first active merchant)",
    )
    parser.add_argument(
        "--export-csv",
        type=str,
        default=None,
        help="Optional path to export products as a CSV file instead of inserting directly",
    )
    args = parser.parse_args()

    limit = max(1, min(args.limit, 150))
    print(f"Fetching up to {limit} products with verified photos from DummyJSON...")
    products = fetch_products_catalog(limit=limit)

    if not products:
        print("No products fetched. Check your internet connection and try again.")
        sys.exit(1)

    if args.export_csv:
        export_csv(products, args.export_csv)
    else:
        seed_into_db(products, merchant_id=args.merchant_id)


if __name__ == "__main__":
    main()
