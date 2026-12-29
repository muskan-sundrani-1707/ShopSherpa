import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Mail,
    KeyRound,
    RefreshCw,
    Check,
    Package,
    XCircle,
    ArrowLeft
} from "lucide-react";
import api from "../services/api";
import { formatCurrency, formatStatusLabel } from "../utils/cart";
import ShopNavbar from "../components/ShopNavbar";
import ShopFooter from "../components/ShopFooter";
import FeedbackBanner from "../components/FeedbackBanner";
import StatusBadge from "../components/StatusBadge";

const TRACKING_STEPS = [
    "placed",
    "confirmed",
    "processing",
    "shipped",
    "out_for_delivery",
    "delivered"
];

function MyOrders() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [verificationToken, setVerificationToken] = useState("");
    const [orders, setOrders] = useState([]);

    const [feedback, setFeedback] = useState(null);
    const [loading, setLoading] = useState(false);

    const [otpSent, setOtpSent] = useState(false);
    const [verified, setVerified] = useState(false);

    const fetchOrders = async (token) => {
        try {
            setLoading(true);

            const response = await api.get("/orders/my-orders", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setOrders(response.data.orders || []);
        } catch (error) {
            if (error.response?.status === 401) {
                setVerified(false);
                setVerificationToken("");
            }
            setFeedback({
                type: "error",
                message: error.response?.data?.error || "Unable to fetch orders."
            });
        } finally {
            setLoading(false);
        }
    };

    const requestOTP = async (e) => {
        if (e) e.preventDefault();
        try {
            setLoading(true);
            setFeedback(null);

            const response = await api.post("/orders/request-otp", { email });

            setOtpSent(true);
            setOtp("");
            setFeedback({
                type: "info",
                message:
                    response.data?.message ||
                    "If orders exist for this email, an OTP has been sent."
            });
        } catch (error) {
            setFeedback({
                type: "error",
                message: error.response?.data?.error || "Unable to send OTP."
            });
        } finally {
            setLoading(false);
        }
    };

    const verifyOTP = async (e) => {
        if (e) e.preventDefault();
        try {
            setLoading(true);
            setFeedback(null);

            const response = await api.post("/orders/verify-otp", { email, otp });
            const token = response.data.verification_token;

            setVerificationToken(token);
            setVerified(true);

            await fetchOrders(token);
            setFeedback({
                type: "success",
                message: "Email verified! Showing your order history."
            });
        } catch (error) {
            setFeedback({
                type: "error",
                message: error.response?.data?.error || "OTP verification failed."
            });
        } finally {
            setLoading(false);
        }
    };

    const renderTracker = (status) => {
        if (status === "cancelled") {
            return (
                <div
                    className="feedback-banner feedback-error"
                    style={{ marginTop: 14, marginBottom: 0 }}
                >
                    <div className="feedback-banner-left">
                        <XCircle size={18} />
                        <span>This item was cancelled and stock has been restored.</span>
                    </div>
                </div>
            );
        }

        const currentIndex = TRACKING_STEPS.indexOf(status);

        return (
            <div className="tracker-steps">
                {TRACKING_STEPS.map((step, index) => {
                    const isDone = index < currentIndex || status === "delivered";
                    const isCurrent = index === currentIndex && status !== "delivered";

                    return (
                        <div
                            key={step}
                            className={`tracker-step ${isDone ? "done" : ""} ${isCurrent ? "current" : ""}`}
                        >
                            {index < TRACKING_STEPS.length - 1 && (
                                <div className="tracker-line" />
                            )}
                            <div className="tracker-node">
                                {isDone ? <Check size={14} strokeWidth={3} /> : index + 1}
                            </div>
                            <span className="tracker-label">{formatStatusLabel(step)}</span>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="shop-shell">
            <ShopNavbar />

            <main className="shop-container">
                <div className="page-head">
                    <div>
                        <h1>My Orders</h1>
                        <p>Verify your email via OTP to view orders and live delivery progress.</p>
                    </div>
                    <div className="page-head-actions">
                        {verified && (
                            <button
                                type="button"
                                className="btn btn-soft"
                                disabled={loading}
                                onClick={() => fetchOrders(verificationToken)}
                            >
                                <RefreshCw size={16} />
                                {loading ? "Refreshing..." : "Refresh Orders"}
                            </button>
                        )}
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => navigate("/shop")}
                        >
                            <ArrowLeft size={16} />
                            Back to Shop
                        </button>
                    </div>
                </div>

                {feedback && (
                    <FeedbackBanner
                        type={feedback.type}
                        message={feedback.message}
                        onDismiss={() => setFeedback(null)}
                    />
                )}

                {!verified ? (
                    <div className="otp-card">
                        <div className="auth-icon">
                            {otpSent ? <KeyRound size={24} /> : <Mail size={24} />}
                        </div>
                        <h2 style={{ textAlign: "center", fontSize: 22 }}>
                            {otpSent ? "Enter Verification Code" : "Verify Your Email"}
                        </h2>
                        <p className="auth-subtitle">
                            {otpSent
                                ? `We sent a 6-digit OTP to ${email} if orders exist.`
                                : "Enter the email address you used during checkout."}
                        </p>

                        <form
                            className="auth-form"
                            onSubmit={otpSent ? verifyOTP : requestOTP}
                        >
                            <div className="form-group">
                                <label className="form-label" htmlFor="order-email">
                                    Email Address
                                </label>
                                <input
                                    id="order-email"
                                    type="email"
                                    className="form-input"
                                    placeholder="you@example.com"
                                    value={email}
                                    disabled={otpSent}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            {otpSent && (
                                <div className="form-group">
                                    <label className="form-label" htmlFor="order-otp">
                                        6-Digit OTP
                                    </label>
                                    <input
                                        id="order-otp"
                                        type="text"
                                        className="form-input tabular"
                                        style={{
                                            fontSize: 20,
                                            letterSpacing: "0.35em",
                                            textAlign: "center",
                                            fontWeight: 700
                                        }}
                                        maxLength="6"
                                        placeholder="••••••"
                                        value={otp}
                                        onChange={(e) =>
                                            setOtp(e.target.value.replace(/\D/g, ""))
                                        }
                                        required
                                    />
                                </div>
                            )}

                            <button
                                type="submit"
                                className="btn btn-primary btn-lg btn-block"
                                disabled={
                                    loading ||
                                    !email.trim() ||
                                    (otpSent && otp.length !== 6)
                                }
                            >
                                {loading
                                    ? otpSent
                                        ? "Verifying..."
                                        : "Sending OTP..."
                                    : otpSent
                                        ? "Verify & View Orders"
                                        : "Send OTP"}
                            </button>

                            {otpSent && (
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        gap: 12,
                                        marginTop: 4
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="auth-link"
                                        disabled={loading}
                                        onClick={() => requestOTP()}
                                    >
                                        Resend OTP
                                    </button>
                                    <button
                                        type="button"
                                        className="auth-link"
                                        onClick={() => {
                                            setOtpSent(false);
                                            setOtp("");
                                            setFeedback(null);
                                        }}
                                    >
                                        Change Email
                                    </button>
                                </div>
                            )}
                        </form>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="empty-state-card">
                        <div className="empty-state-icon">
                            <Package size={28} />
                        </div>
                        <h3>No orders found</h3>
                        <p>Place an order in the store to see live tracking here.</p>
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => navigate("/shop")}
                        >
                            Start Shopping
                        </button>
                    </div>
                ) : (
                    orders.map((order) => (
                        <article className="order-card" key={order.order_id}>
                            <div className="order-card-head">
                                <div>
                                    <h2 style={{ fontSize: 20 }}>Order #{order.order_id}</h2>
                                    <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                                        Placed{" "}
                                        {order.created_at
                                            ? new Date(order.created_at).toLocaleString()
                                            : "recently"}
                                    </p>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                    <StatusBadge status={order.status} />
                                    <strong className="tabular" style={{ fontSize: 20 }}>
                                        {formatCurrency(order.total_amount)}
                                    </strong>
                                </div>
                            </div>

                            {order.items.map((item, idx) => (
                                <div
                                    className="order-item-track"
                                    key={`${order.order_id}-${item.product_id}-${idx}`}
                                >
                                    <div
                                        style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                            gap: 12,
                                            flexWrap: "wrap"
                                        }}
                                    >
                                        <div>
                                            <h3 style={{ fontSize: 16 }}>{item.product_name}</h3>
                                            <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
                                                Qty: {item.quantity} • Unit:{" "}
                                                <span className="tabular">
                                                    {formatCurrency(item.unit_price)}
                                                </span>{" "}
                                                • Subtotal:{" "}
                                                <strong className="tabular" style={{ color: "var(--text)" }}>
                                                    {formatCurrency(item.subtotal)}
                                                </strong>
                                            </p>
                                        </div>
                                        <StatusBadge status={item.status} />
                                    </div>

                                    {renderTracker(item.status)}
                                </div>
                            ))}
                        </article>
                    ))
                )}
            </main>

            <ShopFooter />
        </div>
    );
}

export default MyOrders;
