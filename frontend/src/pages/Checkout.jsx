import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle2,
    ShieldCheck,
    ShoppingBag,
    Package
} from "lucide-react";
import api from "../services/api";
import { readCart, clearCart, formatCurrency } from "../utils/cart";
import ShopNavbar from "../components/ShopNavbar";
import ShopFooter from "../components/ShopFooter";
import FeedbackBanner from "../components/FeedbackBanner";
import StatusBadge from "../components/StatusBadge";

function Checkout() {
    const navigate = useNavigate();

    const [cart, setCart] = useState(() => readCart());
    const [loading, setLoading] = useState(false);
    const [order, setOrder] = useState(null);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        customer_name: "",
        customer_email: "",
        customer_phone: "",
        delivery_address: "",
        pin_code: ""
    });

    const totalAmount = cart.reduce(
        (total, item) => total + Number(item.price) * item.quantity,
        0
    );

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        setError("");

        if (cart.length === 0) {
            setError("Your cart is empty.");
            return;
        }

        setLoading(true);

        try {
            const response = await api.post("/orders/checkout", {
                ...formData,
                items: cart.map((item) => ({
                    product_id: item.id,
                    quantity: item.quantity
                }))
            });

            setOrder(response.data);
            clearCart();
            setCart([]);
        } catch (err) {
            setError(
                err.response?.data?.error ||
                "Unable to place order. Please review your details and try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="shop-shell">
            <ShopNavbar />

            <main className="shop-container">
                {order ? (
                    <div className="checkout-success-card">
                        <div className="success-circle">
                            <CheckCircle2 size={38} />
                        </div>
                        <StatusBadge status={order.status} />
                        <h1 style={{ fontSize: 28 }}>Order Placed Successfully!</h1>
                        <p style={{ color: "var(--text-muted)" }}>
                            Thank you for shopping with ShopSherpa. Use your checkout email on{" "}
                            <strong>My Orders</strong> to track live per-item progress.
                        </p>

                        <div
                            style={{
                                width: "100%",
                                background: "var(--bg)",
                                border: "1px solid var(--border)",
                                borderRadius: "var(--radius-md)",
                                padding: 18,
                                margin: "8px 0"
                            }}
                        >
                            <div className="detail-row">
                                <strong>Order ID</strong>
                                <span className="tabular">#{order.order_id}</span>
                            </div>
                            <div className="detail-row">
                                <strong>Total Paid</strong>
                                <span className="tabular">{formatCurrency(order.total_amount)}</span>
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
                            <button
                                type="button"
                                className="btn btn-primary btn-lg"
                                onClick={() => navigate("/shop/orders")}
                            >
                                <Package size={17} />
                                Track My Order
                            </button>
                            <button
                                type="button"
                                className="btn btn-secondary btn-lg"
                                onClick={() => navigate("/shop")}
                            >
                                Continue Shopping
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="page-head">
                            <div>
                                <h1>Checkout</h1>
                                <p>Enter your delivery details to complete your order.</p>
                            </div>
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => navigate("/shop/cart")}
                            >
                                <ArrowLeft size={16} />
                                Back to Cart
                            </button>
                        </div>

                        {error && (
                            <FeedbackBanner
                                type="error"
                                message={error}
                                onDismiss={() => setError("")}
                            />
                        )}

                        {cart.length === 0 ? (
                            <div className="empty-state-card">
                                <div className="empty-state-icon">
                                    <ShoppingBag size={28} />
                                </div>
                                <h2>Your cart is empty</h2>
                                <p>Add products to your cart before checking out.</p>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => navigate("/shop")}
                                >
                                    Browse Store
                                </button>
                            </div>
                        ) : (
                            <div className="two-col-layout">
                                <form className="card card-pad" onSubmit={handlePlaceOrder}>
                                    <div className="card-header">
                                        <div>
                                            <h2>Delivery Information</h2>
                                            <p>We’ll link this order to your email for OTP tracking.</p>
                                        </div>
                                    </div>

                                    <div className="form-grid-2">
                                        <div className="form-group span-2">
                                            <label className="form-label" htmlFor="customer_name">
                                                Full Name
                                            </label>
                                            <input
                                                id="customer_name"
                                                type="text"
                                                name="customer_name"
                                                className="form-input"
                                                placeholder="Enter your full name"
                                                value={formData.customer_name}
                                                onChange={handleChange}
                                                maxLength={150}
                                                required
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label" htmlFor="customer_email">
                                                Email Address
                                            </label>
                                            <input
                                                id="customer_email"
                                                type="email"
                                                name="customer_email"
                                                className="form-input"
                                                placeholder="you@example.com"
                                                value={formData.customer_email}
                                                onChange={handleChange}
                                                maxLength={150}
                                                required
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label" htmlFor="customer_phone">
                                                Phone Number
                                            </label>
                                            <input
                                                id="customer_phone"
                                                type="tel"
                                                name="customer_phone"
                                                className="form-input"
                                                placeholder="10-digit mobile number"
                                                value={formData.customer_phone}
                                                onChange={handleChange}
                                                maxLength={15}
                                                required
                                            />
                                        </div>

                                        <div className="form-group span-2">
                                            <label className="form-label" htmlFor="delivery_address">
                                                Complete Delivery Address
                                            </label>
                                            <textarea
                                                id="delivery_address"
                                                name="delivery_address"
                                                className="form-textarea"
                                                placeholder="House/Flat no., street, landmark, city, state"
                                                value={formData.delivery_address}
                                                onChange={handleChange}
                                                required
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label" htmlFor="pin_code">
                                                6-Digit PIN Code
                                            </label>
                                            <input
                                                id="pin_code"
                                                type="text"
                                                name="pin_code"
                                                className="form-input tabular"
                                                placeholder="e.g. 400001"
                                                value={formData.pin_code}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (/^\d{0,6}$/.test(value)) {
                                                        setFormData({
                                                            ...formData,
                                                            pin_code: value
                                                        });
                                                    }
                                                }}
                                                maxLength={6}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-lg btn-block"
                                        style={{ marginTop: 22 }}
                                        disabled={loading}
                                    >
                                        <ShieldCheck size={18} />
                                        {loading
                                            ? "Placing Order..."
                                            : `Place Order • ${formatCurrency(totalAmount)}`}
                                    </button>
                                </form>

                                <aside className="summary-card">
                                    <h2 style={{ fontSize: 20, marginBottom: 14 }}>Order Summary</h2>

                                    {cart.map((item) => (
                                        <div className="summary-row" key={item.id}>
                                            <span style={{ minWidth: 0 }}>
                                                <strong style={{ color: "var(--text)" }}>
                                                    {item.name}
                                                </strong>
                                                <br />
                                                <small>Qty: {item.quantity}</small>
                                            </span>
                                            <span className="tabular" style={{ fontWeight: 600 }}>
                                                {formatCurrency(Number(item.price) * item.quantity)}
                                            </span>
                                        </div>
                                    ))}

                                    <div className="summary-total">
                                        <span>Total</span>
                                        <span className="tabular">{formatCurrency(totalAmount)}</span>
                                    </div>
                                </aside>
                            </div>
                        )}
                    </>
                )}
            </main>

            <ShopFooter />
        </div>
    );
}

export default Checkout;
