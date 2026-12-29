import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Search,
    ShoppingBag,
    SlidersHorizontal,
    Sparkles,
    ShieldCheck,
    Truck,
    ChevronLeft,
    ChevronRight,
    Tag
} from "lucide-react";
import api from "../services/api";
import { addItemToCart } from "../utils/cart";
import ShopNavbar from "../components/ShopNavbar";
import ShopFooter from "../components/ShopFooter";
import ProductCard from "../components/ProductCard";
import FeedbackBanner from "../components/FeedbackBanner";

const QUICK_CATEGORIES = [
    "All",
    "Electronics",
    "Accessories",
    "Fashion",
    "Home",
    "Kitchen",
    "Fitness",
    "Beauty"
];

function CustomerSearch() {
    const navigate = useNavigate();

    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [sort, setSort] = useState("newest");
    const [page, setPage] = useState(1);
    const [totalProducts, setTotalProducts] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        let cancelled = false;

        const timer = setTimeout(async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get("/products/search", {
                    params: {
                        q: search,
                        category: category,
                        sort: sort,
                        page: page,
                        limit: 12
                    }
                });

                if (cancelled) return;
                setProducts(response.data.products || []);
                setTotalProducts(response.data.total_products ?? 0);
                setTotalPages(Math.max(response.data.total_pages || 1, 1));
            } catch (err) {
                if (cancelled) return;
                console.error("Product search error:", err);
                setError(
                    err.response?.data?.error ||
                    "Unable to load products right now. Please try again."
                );
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 280);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [search, category, sort, page]);

    const handleSearchChange = (value) => {
        setSearch(value);
        setPage(1);
    };

    const handleCategorySelect = (value) => {
        setCategory(value === "All" ? "" : value);
        setPage(1);
    };

    const handleSortChange = (value) => {
        setSort(value);
        setPage(1);
    };

    const handleAddToCart = (product) => {
        const result = addItemToCart(product);
        setFeedback({
            type: result.ok ? "success" : "error",
            message: result.message
        });
    };

    const scrollToCatalog = () => {
        document.getElementById("shop-catalog")?.scrollIntoView({ behavior: "smooth" });
    };

    return (
        <div className="shop-shell">
            <ShopNavbar />

            <main className="shop-container">
                {/* HERO */}
                <section className="hero-section">
                    <div>
                        <div className="hero-eyebrow">
                            <Sparkles size={14} />
                            AI-Powered Product Intelligence
                        </div>
                        <h1>
                            Discover smarter picks with <span>ShopSherpa</span>
                        </h1>
                        <p className="hero-subtitle">
                            Shop curated products from verified merchants with real-time
                            TF-IDF &amp; cosine similarity recommendations tailored to every item you view.
                        </p>
                        <div className="hero-actions">
                            <button
                                type="button"
                                className="btn hero-btn-light btn-lg"
                                onClick={scrollToCatalog}
                            >
                                <ShoppingBag size={18} />
                                Browse Products
                            </button>
                            <button
                                type="button"
                                className="btn hero-btn-outline btn-lg"
                                onClick={() => navigate("/shop/orders")}
                            >
                                Track My Orders
                            </button>
                        </div>
                    </div>

                    <div className="hero-features">
                        <div className="hero-feature-card">
                            <div className="hero-feature-icon">
                                <Sparkles size={20} />
                            </div>
                            <div>
                                <strong>Smart AI Matching</strong>
                                <span>Instant similarity ranking on every product page</span>
                            </div>
                        </div>
                        <div className="hero-feature-card">
                            <div className="hero-feature-icon">
                                <ShieldCheck size={20} />
                            </div>
                            <div>
                                <strong>Verified Merchants</strong>
                                <span>Only active, admin-approved stores appear here</span>
                            </div>
                        </div>
                        <div className="hero-feature-card">
                            <div className="hero-feature-icon">
                                <Truck size={20} />
                            </div>
                            <div>
                                <strong>Live Order Tracking</strong>
                                <span>OTP-protected history with per-item progress</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* FEEDBACK */}
                {feedback && (
                    <FeedbackBanner
                        type={feedback.type}
                        message={feedback.message}
                        onDismiss={() => setFeedback(null)}
                        action={
                            feedback.type === "success" ? (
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

                {/* SEARCH & FILTER */}
                <section id="shop-catalog">
                    <div className="catalog-toolbar">
                        <div className="input-icon-wrap">
                            <Search size={18} />
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Search products by name or category..."
                                value={search}
                                onChange={(e) => handleSearchChange(e.target.value)}
                            />
                        </div>

                        <div className="input-icon-wrap">
                            <Tag size={17} />
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Filter category..."
                                value={category}
                                onChange={(e) => {
                                    setCategory(e.target.value);
                                    setPage(1);
                                }}
                            />
                        </div>

                        <div className="input-icon-wrap">
                            <SlidersHorizontal size={17} />
                            <select
                                className="form-select"
                                style={{ paddingLeft: "38px" }}
                                value={sort}
                                onChange={(e) => handleSortChange(e.target.value)}
                            >
                                <option value="newest">Newest First</option>
                                <option value="price_asc">Price: Low to High</option>
                                <option value="price_desc">Price: High to Low</option>
                                <option value="name">Name: A to Z</option>
                            </select>
                        </div>
                    </div>

                    <div className="category-chips" role="tablist" aria-label="Product categories">
                        {QUICK_CATEGORIES.map((cat) => {
                            const active =
                                (cat === "All" && !category.trim()) ||
                                category.trim().toLowerCase() === cat.toLowerCase();
                            return (
                                <button
                                    key={cat}
                                    type="button"
                                    className={`category-chip ${active ? "active" : ""}`}
                                    onClick={() => handleCategorySelect(cat)}
                                >
                                    {cat}
                                </button>
                            );
                        })}
                    </div>

                    <div className="catalog-meta">
                        <h2>
                            {category.trim() ? `${category} Products` : "Explore Products"}
                        </h2>
                        <span className="catalog-count tabular">
                            {loading
                                ? "Loading..."
                                : `${totalProducts} product${totalProducts === 1 ? "" : "s"} found`}
                        </span>
                    </div>

                    {error && (
                        <FeedbackBanner
                            type="error"
                            message={error}
                            onDismiss={() => setError("")}
                        />
                    )}

                    {loading ? (
                        <div className="product-grid">
                            {Array.from({ length: 8 }).map((_, idx) => (
                                <div className="skeleton-card" key={idx}>
                                    <div className="skeleton" style={{ aspectRatio: "4 / 3" }} />
                                    <div className="skeleton" style={{ height: 14, width: "40%" }} />
                                    <div className="skeleton" style={{ height: 20, width: "80%" }} />
                                    <div className="skeleton" style={{ height: 34, width: "100%" }} />
                                    <div className="skeleton" style={{ height: 36, width: "100%" }} />
                                </div>
                            ))}
                        </div>
                    ) : !error && products.length === 0 ? (
                        <div className="empty-state-card">
                            <div className="empty-state-icon">
                                <ShoppingBag size={28} />
                            </div>
                            <h3>No matching products found</h3>
                            <p>
                                Try adjusting your search term or category filter to discover
                                items from active ShopSherpa sellers.
                            </p>
                            {(search || category) && (
                                <button
                                    type="button"
                                    className="btn btn-soft"
                                    onClick={() => {
                                        setSearch("");
                                        setCategory("");
                                        setPage(1);
                                    }}
                                >
                                    Clear Filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="product-grid">
                                {products.map((product) => (
                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                        onView={(item) => navigate(`/shop/product/${item.id}`)}
                                        onAddToCart={handleAddToCart}
                                    />
                                ))}
                            </div>

                            {totalPages > 1 && (
                                <div className="pagination">
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        disabled={page <= 1}
                                        onClick={() => {
                                            setPage((p) => Math.max(1, p - 1));
                                            scrollToCatalog();
                                        }}
                                    >
                                        <ChevronLeft size={16} />
                                        Previous
                                    </button>
                                    <span className="pagination-info tabular">
                                        Page {page} of {totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        disabled={page >= totalPages}
                                        onClick={() => {
                                            setPage((p) => Math.min(totalPages, p + 1));
                                            scrollToCatalog();
                                        }}
                                    >
                                        Next
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </main>

            <ShopFooter />
        </div>
    );
}

export default CustomerSearch;
