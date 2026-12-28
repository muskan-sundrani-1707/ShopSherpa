
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    ShoppingBag,
    Store,
    MapPin,
    Mail,
    Phone,
    ShoppingCart
} from "lucide-react";
import api from "../services/api";

function ProductDetails() {
    const { productId } = useParams();
    const navigate = useNavigate();

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get(
                    `/products/${productId}/details`
                );

                setProduct(response.data.product);

            } catch (err) {
                console.error("Product details error:", err);
                setError(
                    err.response?.data?.error ||
                    "Unable to load product details."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchProduct();
    }, [productId]);

    const handleAddToCart = () => {
        try {
            const existingCart = JSON.parse(
                localStorage.getItem("shopsherpa_cart") || "[]"
            );

            const existingItem = existingCart.find(
                item => item.id === product.id
            );

            if (existingItem) {
                if (existingItem.quantity >= product.stock_quantity) {
                    alert("Available stock limit reached.");
                    return;
                }

                existingItem.quantity += 1;

            } else {
                existingCart.push({
                    ...product,
                    quantity: 1
                });
            }

            localStorage.setItem(
                "shopsherpa_cart",
                JSON.stringify(existingCart)
            );

            alert("Product added to cart successfully!");

        } catch (err) {
            console.error("Add to cart error:", err);
            alert("Unable to add product to cart.");
        }
    };

    if (loading) {
        return (
            <div className="customer-message">
                Loading product details...
            </div>
        );
    }

    if (error) {
        return (
            <div className="customer-search-page">
                <p className="customer-error">{error}</p>
                <button onClick={() => navigate("/shop")}>
                    Back to Shop
                </button>
            </div>
        );
    }

    if (!product) return null;

    return (
        <div className="customer-search-page">

            <button
                className="customer-back-button"
                onClick={() => navigate("/shop")}
            >
                <ArrowLeft size={18} />
                Back to Shop
            </button>

            <div className="customer-product-detail-container">

                <div className="customer-product-detail-image">
                    {product.image_url ? (
                        <img
                            src={product.image_url}
                            alt={product.name}
                        />
                    ) : (
                        <div className="customer-product-placeholder">
                            <ShoppingBag size={65} />
                        </div>
                    )}
                </div>

                <div className="customer-product-detail-info">

                    <span className="customer-category">
                        {product.category}
                    </span>

                    <h1>{product.name}</h1>

                    <h2>
                        ₹{Number(product.price).toLocaleString("en-IN")}
                    </h2>

                    <p>
                        {product.description ||
                            "No description available."}
                    </p>

                    <p className="customer-stock">
                        {product.stock_quantity > 0
                            ? "In Stock"
                            : "Out of Stock"}
                    </p>

                    <p>Product ID: {product.id}</p>

                    <button
                        className="customer-add-cart-button"
                        onClick={handleAddToCart}
                        disabled={product.stock_quantity <= 0}
                    >
                        <ShoppingCart size={18} />
                        {product.stock_quantity > 0
                            ? "Add to Cart"
                            : "Out of Stock"}
                    </button>

                    <button
                        onClick={() => navigate("/shop/cart")}
                    >
                        View Cart
                    </button>

                </div>

            </div>

            {product.store && (
                <div className="customer-store-info">

                    <h2>
                        <Store size={22} />
                        Store Information
                    </h2>

                    <h3>{product.store.name}</h3>

                    <p>
                        <MapPin size={17} />
                        {product.store.address}, {product.store.pin_code}
                    </p>

                    <p>
                        <Mail size={17} />
                        {product.store.support_email}
                    </p>

                    <p>
                        <Phone size={17} />
                        {product.store.support_phone}
                    </p>

                </div>
            )}

        </div>
    );
}

export default ProductDetails;
