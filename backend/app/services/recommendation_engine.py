
import threading
import time

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.models import db, Product, Merchant


_CACHE_LOCK = threading.Lock()
_CACHE_TTL_SECONDS = 300  # Safety TTL in case catalog changes outside Flask routes

_cache = {
    "built_at": 0.0,
    "signature": None,
    "products": [],      # List of plain dicts (no detached ORM objects)
    "id_to_index": {},   # product_id -> index in products / tfidf_matrix
    "tfidf_matrix": None,
}


def invalidate_recommendation_cache():
    """Clear the cached TF-IDF index so the next request rebuilds it."""
    with _CACHE_LOCK:
        _cache["built_at"] = 0.0
        _cache["signature"] = None
        _cache["products"] = []
        _cache["id_to_index"] = {}
        _cache["tfidf_matrix"] = None


def _get_catalog_signature():
    """Cheap aggregate check to detect catalog changes without loading full rows."""
    row = (
        db.session.query(
            db.func.count(Product.id),
            db.func.max(Product.id),
            db.func.max(Product.created_at),
        )
        .join(Merchant, Product.merchant_id == Merchant.id)
        .filter(
            Product.status == "active",
            Merchant.status == "active",
        )
        .first()
    )
    if not row:
        return (0, None, None)
    return (row[0] or 0, row[1], row[2].isoformat() if row[2] else None)


def _build_weighted_text(product_dict):
    """
    Build weighted text representation for TF-IDF vectorization.
    Category and name are repeated so they carry stronger relevance than
    long descriptions while still matching descriptive keywords.
    """
    name = (product_dict.get("name") or "").strip()
    category = (product_dict.get("category") or "").strip()
    description = (product_dict.get("description") or "").strip()

    parts = [name, name, category, category, description]
    return " ".join(part for part in parts if part)


def _load_or_refresh_index():
    """Return a fresh cached TF-IDF index, rebuilding only when necessary."""
    now = time.monotonic()
    signature = _get_catalog_signature()

    with _CACHE_LOCK:
        is_fresh = (
            _cache["signature"] == signature
            and (now - _cache["built_at"]) < _CACHE_TTL_SECONDS
            and _cache["products"]
            and _cache["tfidf_matrix"] is not None
        )
        if is_fresh:
            return (
                _cache["products"],
                _cache["id_to_index"],
                _cache["tfidf_matrix"],
            )

    # Fetch all active products from active merchants once
    rows = (
        db.session.query(Product)
        .join(Merchant, Product.merchant_id == Merchant.id)
        .filter(
            Product.status == "active",
            Merchant.status == "active",
        )
        .order_by(Product.id.asc())
        .all()
    )

    products = [
        {
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "category": p.category,
            "price": p.price,
            "stock_quantity": p.stock_quantity,
            "image_url": p.image_url,
            "merchant_id": p.merchant_id,
        }
        for p in rows
    ]

    id_to_index = {p["id"]: idx for idx, p in enumerate(products)}
    tfidf_matrix = None

    if products:
        texts = [_build_weighted_text(p) for p in products]
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True,
            token_pattern=r"(?u)\b[a-zA-Z0-9][a-zA-Z0-9-]+\b",
        )
        try:
            tfidf_matrix = vectorizer.fit_transform(texts)
        except ValueError:
            tfidf_matrix = None

    with _CACHE_LOCK:
        _cache["built_at"] = now
        _cache["signature"] = signature
        _cache["products"] = products
        _cache["id_to_index"] = id_to_index
        _cache["tfidf_matrix"] = tfidf_matrix

    return products, id_to_index, tfidf_matrix


def get_product_recommendations_with_status(product_id, limit=6):
    """
    Generate content-based recommendations and report whether the target
    product exists and is active.

    Returns:
        tuple: (product_found: bool, recommendations: list[dict])
    """
    if isinstance(product_id, bool) or not isinstance(product_id, int) or product_id <= 0:
        return False, []

    products, id_to_index, tfidf_matrix = _load_or_refresh_index()

    if product_id not in id_to_index:
        return False, []

    if len(products) <= 1:
        return True, []

    target_idx = id_to_index[product_id]
    target_product = products[target_idx]
    target_category = (target_product.get("category") or "").strip().lower()

    recommendations = []
    included_ids = {product_id}

    # 1. Rank by TF-IDF Cosine Similarity
    if tfidf_matrix is not None:
        similarity_scores = cosine_similarity(
            tfidf_matrix[target_idx : target_idx + 1],
            tfidf_matrix,
        ).flatten()

        ranked_indices = sorted(
            (i for i in range(len(products)) if i != target_idx),
            key=lambda i: (
                float(similarity_scores[i]),
                1 if (products[i].get("category") or "").strip().lower() == target_category else 0,
            ),
            reverse=True,
        )

        for idx in ranked_indices:
            if len(recommendations) >= limit:
                break

            score = float(similarity_scores[idx])
            if score <= 0:
                continue

            item = products[idx]
            recommendations.append({
                **item,
                "similarity_score": round(score, 4),
                "match_type": "content_similarity",
            })
            included_ids.add(item["id"])

    # 2. Fallback to same-category active products when TF-IDF finds zero matches
    #    (e.g., short/stopword-only names or empty descriptions)
    if not recommendations and target_category:
        for item in products:
            if len(recommendations) >= limit:
                break
            if item["id"] in included_ids:
                continue
            item_category = (item.get("category") or "").strip().lower()
            if item_category == target_category:
                recommendations.append({
                    **item,
                    "similarity_score": 0.0,
                    "match_type": "category_fallback",
                })
                included_ids.add(item["id"])

    return True, recommendations


def get_product_recommendations(product_id, limit=6):
    """
    Backwards-compatible wrapper returning only the recommendations list.
    """
    _, recommendations = get_product_recommendations_with_status(product_id, limit)
    return recommendations
