
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Search,
    ShoppingBag,
    SlidersHorizontal
} from "lucide-react";
import api from "../services/api";

function CustomerSearch() {
    const navigate = useNavigate();

    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [sort, setSort] = useState("newest");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchProducts = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get("/products/search", {
                    params: {
                        q: search,
                        category: category,
                        sort: sort
                    }
                });

                setProducts(response.data.products || []);

            } catch (err) {
                console.error("Product search error:", err);
                setError("Unable to load products. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        const delay = setTimeout(fetchProducts, 400);

        return () => clearTimeout(delay);

    }, [search, category, sort]);

    return (
        <div className="customer-search-page">

            <header className="customer-search-header">
    <div>
        <h1>ShopSherpa</h1>
        <p>Find and compare products easily.</p>
    </div>

    <div style={{
        display: "flex",
        alignItems: "center",
        gap: "15px"
    }}>

        <button
            onClick={() => navigate("/shop/orders")}
            style={{
                padding: "10px 18px",
                borderRadius: "8px",
                border: "1px solid #ddd",
                cursor: "pointer"
            }}
        >
            My Orders
        </button>

        <ShoppingBag size={28} />

    </div>
</header>

            <section className="customer-search-content">

                <h2>Discover Products</h2>
                <p className="customer-subtitle">
                    Search products from available sellers.
                </p>

                <div className="customer-search-controls">

                    <div className="customer-search-input">
                        <Search size={20} />

                        <input
                            type="text"
                            placeholder="Search products by name or category..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <div className="customer-filter-input">
                        <input
                            type="text"
                            placeholder="Filter by category"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                        />
                    </div>

                    <div className="customer-sort-input">
                        <SlidersHorizontal size={18} />

                        <select
                            value={sort}
                            onChange={(e) => setSort(e.target.value)}
                        >
                            <option value="newest">Newest First</option>
                            <option value="price_asc">Price: Low to High</option>
                            <option value="price_desc">Price: High to Low</option>
                            <option value="name">Name: A to Z</option>
                        </select>
                    </div>

                </div>

                {loading && (
                    <p className="customer-message">
                        Loading products...
                    </p>
                )}

                {error && (
                    <p className="customer-error">
                        {error}
                    </p>
                )}

                {!loading && !error && products.length === 0 && (
                    <div className="customer-empty-state">
                        <ShoppingBag size={45} />
                        <h3>No products available</h3>
                        <p>
                            Products from active sellers will appear here.
                        </p>
                    </div>
                )}

                {!loading && !error && products.length > 0 && (
                    <>
                        <p className="customer-result-count">
                            {products.length} products found
                        </p>

                        <div className="customer-product-grid">

                            {products.map((product) => (
                                <div
                                    className="customer-product-card"
                                    key={product.id}
                                    onClick={() =>
                                        navigate(`/shop/product/${product.id}`)
                                    }
                                    style={{ cursor: "pointer" }}
                                >
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                        />
                                    ) : (
                                        <div className="customer-product-placeholder">
                                            <ShoppingBag size={35} />
                                        </div>
                                    )}

                                    <div className="customer-product-details">
                                        <span className="customer-category">
                                            {product.category}
                                        </span>

                                        <h3>{product.name}</h3>

                                        <p>
                                            {product.description ||
                                                "No description available"}
                                        </p>

                                        <strong>
                                            ₹{Number(product.price).toLocaleString("en-IN")}
                                        </strong>

                                        <span className="customer-stock">
                                            {product.stock_quantity > 0
                                                ? "In Stock"
                                                : "Out of Stock"}
                                        </span>
                                    </div>
                                </div>
                            ))}

                        </div>
                    </>
                )}

            </section>
        </div>
    );
}

export default CustomerSearch;
