import { useState } from "react";
import { ShoppingBag, ShoppingCart, Sparkles, Eye } from "lucide-react";
import { formatCurrency } from "../utils/cart";
import StatusBadge from "./StatusBadge";

function ProductCard({
    product,
    onView,
    onAddToCart,
    showSimilarity = false
}) {
    const [imgFailed, setImgFailed] = useState(false);
    const inStock = (product.stock_quantity || 0) > 0;
    const isFallback = product.match_type === "category_fallback";
    const similarityPct =
        typeof product.similarity_score === "number"
            ? Math.max(0, Math.min(100, product.similarity_score * 100))
            : null;

    return (
        <article
            className="product-card"
            onClick={() => onView?.(product)}
        >
            <div className="product-card-media">
                {product.image_url && !imgFailed ? (
                    <img
                        src={product.image_url}
                        alt={product.name}
                        loading="lazy"
                        onError={() => setImgFailed(true)}
                    />
                ) : (
                    <div className="product-card-placeholder">
                        <ShoppingBag size={40} strokeWidth={1.6} />
                    </div>
                )}

                <div className="product-card-badge-top">
                    <StatusBadge
                        status={inStock ? "in_stock" : "out_of_stock"}
                        label={inStock ? "In Stock" : "Out of Stock"}
                    />
                </div>

                {showSimilarity && (
                    <div className="product-card-badge-right">
                        <span className="status-badge status-ai">
                            <Sparkles size={12} />
                            {isFallback
                                ? "Same Category"
                                : `${similarityPct?.toFixed(1) ?? "0.0"}% Match`}
                        </span>
                    </div>
                )}
            </div>

            <div className="product-card-body">
                <span className="product-card-category">{product.category}</span>
                <h3 className="product-card-title">{product.name}</h3>
                <p className="product-card-desc">
                    {product.description || "Verified product from an active ShopSherpa merchant."}
                </p>

                {showSimilarity && !isFallback && similarityPct !== null && (
                    <div className="ai-score-meter">
                        <div className="ai-score-label">
                            <span>AI Similarity</span>
                            <span className="tabular">{similarityPct.toFixed(1)}%</span>
                        </div>
                        <div className="ai-score-track">
                            <div
                                className="ai-score-fill"
                                style={{ width: `${Math.max(similarityPct, 8)}%` }}
                            />
                        </div>
                    </div>
                )}

                <div className="product-card-price-row">
                    <span className="product-card-price tabular">
                        {formatCurrency(product.price)}
                    </span>
                    <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        {inStock ? `${product.stock_quantity} left` : "Unavailable"}
                    </span>
                </div>

                <div className="product-card-actions">
                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            onView?.(product);
                        }}
                    >
                        <Eye size={14} />
                        View
                    </button>

                    <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!inStock}
                        onClick={(e) => {
                            e.stopPropagation();
                            onAddToCart?.(product);
                        }}
                    >
                        <ShoppingCart size={14} />
                        {inStock ? "Add" : "Sold Out"}
                    </button>
                </div>
            </div>
        </article>
    );
}

export default ProductCard;
