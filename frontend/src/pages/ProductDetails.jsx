import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    ShoppingBag,
    Store,
    MapPin,
    Mail,
    Phone,
    ShoppingCart,
    Sparkles,
    RefreshCw,
    CheckCircle2
} from "lucide-react";
import api from "../services/api";
import { addItemToCart, formatCurrency } from "../utils/cart";
import ShopNavbar from "../components/ShopNavbar";
import ShopFooter from "../components/ShopFooter";
import ProductCard from "../components/ProductCard";
import StatusBadge from "../components/StatusBadge";
import FeedbackBanner from "../components/FeedbackBanner";

function ProductDetails() {
    const { productId } = useParams();
    const navigate = useNavigate();

    const [product, setProduct] = useState(null);
    const [recommendations, setRecommendations] = useState([]);

    const [loading, setLoading] = useState(true);
    const [recommendationsLoading, setRecommendationsLoading] = useState(true);
    const [recommendationsError, setRecommendationsError] = useState("");
    const [cartFeedback, setCartFeedback] = useState(null);
    const [mainImgBroken, setMainImgBroken] = useState(false);
    const [error, setError] = useState("");

    const fetchRecommendations = useCallback(async (id, isCancelled = () => false) => {
        try {
            setRecommendationsLoading(true);
            setRecommendationsError("");

            const recommendationResponse = await api.get(
                `/products/${id}/recommendations`
            );

            if (!isCancelled()) {
                setRecommendations(
                    recommendationResponse.data.recommendations || []
                );
            }
        } catch (recommendationError) {
            console.error("Recommendation error:", recommendationError);
            if (!isCancelled()) {
                setRecommendations([]);
                setRecommendationsError(
                    recommendationError.response?.data?.error ||
                    "Unable to load recommendations right now."
                );
            }
        } finally {
            if (!isCancelled()) {
                setRecommendationsLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        window.scrollTo({ top: 0, behavior: "smooth" });

        const load = async () => {
            try {
                setLoading(true);
                setError("");
                setProduct(null);
                setRecommendations([]);
                setRecommendationsError("");
                setRecommendationsLoading(true);
                setCartFeedback(null);
                setMainImgBroken(false);

                const response = await api.get(`/products/${productId}/details`);
                if (cancelled) return;

                setProduct(response.data.product);
                await fetchRecommendations(productId, () => cancelled);
            } catch (err) {
                console.error("Product details error:", err);
                if (!cancelled) {
                    setError(
                        err.response?.data?.error ||
                        "Unable to load product details."
                    );
                    setRecommendationsLoading(false);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [productId, fetchRecommendations]);

    const handleAddToCart = (selectedProduct = product) => {
        const result = addItemToCart(selectedProduct);
        setCartFeedback({
            type: result.ok ? "success" : "error",
            message: result.message
        });
    };

    const inStock = (product?.stock_quantity || 0) > 0;

    return (
        <div className="shop-shell">
            <ShopNavbar />

            <main className="shop-container">
                <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginBottom: 20 }}
                    onClick={() => navigate("/shop")}
                >
                    <ArrowLeft size={16} />
                    Back to Shop
                </button>

                {cartFeedback && (
                    <FeedbackBanner
                        type={cartFeedback.type}
                        message={cartFeedback.message}
                        onDismiss={() => setCartFeedback(null)}
                        action={
                            cartFeedback.type === "success" ? (
                                <button
                                    type="button"
                                    className="btn btn-sm btn-success"
                                    onClick={() => navigate("/shop/cart")}
                                >
                                    View Cart
                                </button>
                            ) : null
                        }
                    />
                )}

                {loading ? (
                    <div className="pdp-grid">
                        <div className="skeleton" style={{ aspectRatio: "4 / 3", borderRadius: 16 }} />
                        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                            <div className="skeleton" style={{ height: 22, width: "30%" }} />
                            <div className="skeleton" style={{ height: 38, width: "80%" }} />
                            <div className="skeleton" style={{ height: 42, width: "35%" }} />
                            <div className="skeleton" style={{ height: 80, width: "100%" }} />
                            <div className="skeleton" style={{ height: 48, width: "60%" }} />
                        </div>
                    </div>
                ) : error ? (
                    <div className="empty-state-card">
                        <div className="empty-state-icon">
                            <ShoppingBag size={28} />
                        </div>
                        <h3>Product Unavailable</h3>
                        <p>{error}</p>
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => navigate("/shop")}
                        >
                            Return to Storefront
                        </button>
                    </div>
                ) : product ? (
                    <>
                        {/* PRODUCT DETAILS */}
                        <div className="pdp-grid">
                            <div className="pdp-media">
                                {product.image_url && !mainImgBroken ? (
                                    <img
                                        src={product.image_url}
                                        alt={product.name}
                                        onError={() => setMainImgBroken(true)}
                                    />
                                ) : (
                                    <ShoppingBag size={72} strokeWidth={1.4} />
                                )}
                            </div>

                            <div className="pdp-info">
                                <div className="pdp-meta-row">
                                    <StatusBadge
                                        status={inStock ? "in_stock" : "out_of_stock"}
                                        label={
                                            inStock
                                                ? `In Stock (${product.stock_quantity} available)`
                                                : "Out of Stock"
                                        }
                                    />
                                    <StatusBadge
                                        variant="status-info"
                                        dot={false}
                                        label={product.category}
                                    />
                                </div>

                                <h1 className="pdp-title">{product.name}</h1>

                                <div className="pdp-price tabular">
                                    {formatCurrency(product.price)}
                                </div>

                                <p className="pdp-desc">
                                    {product.description ||
                                        "No additional description provided by this merchant."}
                                </p>

                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 8,
                                        fontSize: 13,
                                        color: "var(--success)",
                                        fontWeight: 600
                                    }}
                                >
                                    <CheckCircle2 size={16} />
                                    Verified seller listing • Product ID #{product.id}
                                </div>

                                <div className="pdp-cta-row">
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-lg"
                                        disabled={!inStock}
                                        onClick={() => handleAddToCart(product)}
                                    >
                                        <ShoppingCart size={18} />
                                        {inStock ? "Add to Cart" : "Out of Stock"}
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-lg"
                                        onClick={() => navigate("/shop/cart")}
                                    >
                                        Go to Cart
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* STORE INFORMATION */}
                        {product.store && (
                            <section className="pdp-store-card">
                                <div className="pdp-store-header">
                                    <div className="pdp-store-icon">
                                        <Store size={20} />
                                    </div>
                                    <div>
                                        <h2 style={{ fontSize: 18 }}>{product.store.name}</h2>
                                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                            Verified ShopSherpa Merchant
                                        </span>
                                    </div>
                                </div>

                                <div className="pdp-store-meta">
                                    <div className="pdp-store-item">
                                        <MapPin size={16} />
                                        <span>
                                            {product.store.address}, {product.store.pin_code}
                                        </span>
                                    </div>
                                    <div className="pdp-store-item">
                                        <Mail size={16} />
                                        <span>{product.store.support_email}</span>
                                    </div>
                                    <div className="pdp-store-item">
                                        <Phone size={16} />
                                        <span>{product.store.support_phone}</span>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* AI RECOMMENDATIONS */}
                        <section className="ai-section">
                            <div className="ai-section-header">
                                <div className="ai-section-title">
                                    <div className="ai-badge-icon">
                                        <Sparkles size={21} />
                                    </div>
                                    <div>
                                        <h2>AI Recommended Products</h2>
                                        <p>
                                            Ranked using TF-IDF vectorization &amp; Cosine Similarity
                                        </p>
                                    </div>
                                </div>
                                <StatusBadge
                                    variant="status-ai"
                                    dot={false}
                                    label="Powered by scikit-learn"
                                />
                            </div>

                            {recommendationsLoading ? (
                                <div className="product-grid">
                                    {Array.from({ length: 4 }).map((_, idx) => (
                                        <div className="skeleton-card" key={idx}>
                                            <div className="skeleton" style={{ aspectRatio: "4 / 3" }} />
                                            <div className="skeleton" style={{ height: 16, width: "70%" }} />
                                            <div className="skeleton" style={{ height: 24, width: "45%" }} />
                                        </div>
                                    ))}
                                </div>
                            ) : recommendationsError ? (
                                <FeedbackBanner
                                    type="error"
                                    message={recommendationsError}
                                    action={
                                        <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => fetchRecommendations(productId)}
                                        >
                                            <RefreshCw size={14} />
                                            Retry
                                        </button>
                                    }
                                />
                            ) : recommendations.length === 0 ? (
                                <div className="empty-state-card" style={{ padding: "32px 20px" }}>
                                    <Sparkles size={26} color="var(--ai)" />
                                    <h3>No similar items yet</h3>
                                    <p>
                                        As merchants add more products in related categories, AI
                                        recommendations will appear automatically here.
                                    </p>
                                </div>
                            ) : (
                                <div className="product-grid">
                                    {recommendations.map((item) => (
                                        <ProductCard
                                            key={item.id}
                                            product={item}
                                            showSimilarity
                                            onView={(rec) => navigate(`/shop/product/${rec.id}`)}
                                            onAddToCart={handleAddToCart}
                                        />
                                    ))}
                                </div>
                            )}
                        </section>
                    </>
                ) : null}
            </main>

            <ShopFooter />
        </div>
    );
}

export default ProductDetails;
