
import { useState } from "react";
import api from "../services/api";

function MyOrders() {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [verificationToken, setVerificationToken] = useState("");
    const [orders, setOrders] = useState([]);

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const [otpSent, setOtpSent] = useState(false);
    const [verified, setVerified] = useState(false);

    const trackingSteps = [
        "placed",
        "confirmed",
        "processing",
        "shipped",
        "out_for_delivery",
        "delivered"
    ];

    const formatStatus = (status) => {
        return status
            ?.replaceAll("_", " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const getStatusColor = (status) => {
        if (status === "delivered") return "#15803d";
        if (status === "cancelled") return "#dc2626";

        if (
            status === "shipped" ||
            status === "out_for_delivery"
        ) {
            return "#2563eb";
        }

        if (status === "processing") return "#d97706";

        return "#475569";
    };

    const fetchOrders = async (token) => {
        try {
            setLoading(true);

            const response = await api.get(
                "/orders/my-orders",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setOrders(response.data.orders || []);
            setMessage("");

        } catch (error) {
            setMessage(
                error.response?.data?.error ||
                "Unable to fetch orders"
            );
        } finally {
            setLoading(false);
        }
    };

    const requestOTP = async () => {
        try {
            setLoading(true);
            setMessage("");

            await api.post(
                "/orders/request-otp",
                { email }
            );

            setOtpSent(true);

            setMessage(
                "If orders exist for this email, an OTP will be sent."
            );

        } catch (error) {
            setMessage(
                error.response?.data?.error ||
                "Unable to send OTP"
            );
        } finally {
            setLoading(false);
        }
    };

    const verifyOTP = async () => {
        try {
            setLoading(true);
            setMessage("");

            const response = await api.post(
                "/orders/verify-otp",
                { email, otp }
            );

            const token = response.data.verification_token;

            setVerificationToken(token);
            setVerified(true);

            await fetchOrders(token);

            setMessage("Email verified successfully!");

        } catch (error) {
            setMessage(
                error.response?.data?.error ||
                "OTP verification failed"
            );
        } finally {
            setLoading(false);
        }
    };

    // Visual tracking progress
    const renderTrackingProgress = (status) => {
        if (status === "cancelled") {
            return (
                <div style={{
                    padding: "14px",
                    background: "#fee2e2",
                    color: "#b91c1c",
                    borderRadius: "8px",
                    fontWeight: "bold",
                    marginTop: "15px"
                }}>
                    <span>Order Cancelled</span>
                    <p style={{ marginBottom: 0, fontWeight: "normal" }}>
                        This product order has been cancelled.
                    </p>
                </div>
            );
        }

        const currentIndex = trackingSteps.indexOf(status);

        return (
            <div style={{ marginTop: "20px" }}>

                <h4>Delivery Progress</h4>

                <div style={{
                    display: "flex",
                    alignItems: "flex-start",
                    width: "100%",
                    marginTop: "20px"
                }}>

                    {trackingSteps.map((step, index) => {
                        const completed = index <= currentIndex;

                        return (
                            <div
                                key={step}
                                style={{
                                    flex: 1,
                                    textAlign: "center",
                                    position: "relative"
                                }}
                            >

                                <div style={{
                                    width: "22px",
                                    height: "22px",
                                    borderRadius: "50%",
                                    background: completed
                                        ? "#16a34a"
                                        : "#d1d5db",
                                    margin: "0 auto",
                                    position: "relative",
                                    zIndex: 1,
                                    border: "3px solid white",
                                    boxSizing: "content-box"
                                }} />

                                {index < trackingSteps.length - 1 && (
                                    <div style={{
                                        position: "absolute",
                                        height: "4px",
                                        background: index < currentIndex
                                            ? "#16a34a"
                                            : "#d1d5db",
                                        top: "12px",
                                        left: "50%",
                                        width: "100%",
                                        zIndex: 0
                                    }} />
                                )}

                                <p style={{
                                    fontSize: "11px",
                                    marginTop: "10px",
                                    color: completed
                                        ? "#15803d"
                                        : "#6b7280",
                                    fontWeight: completed
                                        ? "bold"
                                        : "normal",
                                    overflowWrap: "anywhere"
                                }}>
                                    {formatStatus(step)}
                                </p>

                            </div>
                        );
                    })}

                </div>

                <p style={{
                    color: getStatusColor(status),
                    fontWeight: "bold",
                    marginTop: "15px"
                }}>
                    Current Status: {formatStatus(status)}
                </p>

            </div>
        );
    };

    return (
        <div style={{
            maxWidth: "1000px",
            margin: "40px auto",
            padding: "20px"
        }}>

            <h1>My Orders</h1>

            <p>
                Track your products and check their delivery progress.
            </p>

            {!verified && (
                <div style={{
                    border: "1px solid #ddd",
                    borderRadius: "10px",
                    padding: "20px",
                    marginTop: "20px"
                }}>

                    <label>Email Address</label>

                    <input
                        type="email"
                        placeholder="Enter your checkout email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        style={{
                            display: "block",
                            width: "100%",
                            boxSizing: "border-box",
                            padding: "12px",
                            margin: "10px 0"
                        }}
                    />

                    {!otpSent && (
                        <button
                            onClick={requestOTP}
                            disabled={loading || !email.trim()}
                        >
                            {loading ? "Sending..." : "Send OTP"}
                        </button>
                    )}

                    {otpSent && (
                        <>
                            <input
                                type="text"
                                maxLength="6"
                                placeholder="Enter 6-digit OTP"
                                value={otp}
                                onChange={(e) =>
                                    setOtp(
                                        e.target.value.replace(/\D/g, "")
                                    )
                                }
                                style={{
                                    display: "block",
                                    width: "100%",
                                    boxSizing: "border-box",
                                    padding: "12px",
                                    margin: "10px 0"
                                }}
                            />

                            <button
                                onClick={verifyOTP}
                                disabled={loading || otp.length !== 6}
                            >
                                {loading ? "Verifying..." : "Verify OTP"}
                            </button>
                        </>
                    )}

                </div>
            )}

            {message && (
                <p style={{ marginTop: "15px" }}>
                    {message}
                </p>
            )}

            {verified && (
                <div style={{ marginTop: "30px" }}>

                    <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px"
                    }}>

                        <h2>Your Order History</h2>

                        <button
                            onClick={() => fetchOrders(verificationToken)}
                            disabled={loading}
                        >
                            {loading ? "Refreshing..." : "Refresh Orders"}
                        </button>

                    </div>

                    {orders.length === 0 ? (
                        <p>No previous orders found.</p>
                    ) : (
                        orders.map((order) => (

                            <div
                                key={order.order_id}
                                style={{
                                    border: "1px solid #ddd",
                                    padding: "20px",
                                    margin: "20px 0",
                                    borderRadius: "10px",
                                    background: "#fff"
                                }}
                            >

                                <h3>Order #{order.order_id}</h3>

                                <p>
                                    <strong>Total Amount:</strong>{" "}
                                    ₹{order.total_amount}
                                </p>

                                <p>
                                    <strong>Order Date:</strong>{" "}
                                    {order.created_at
                                        ? new Date(
                                            order.created_at
                                        ).toLocaleString()
                                        : "N/A"}
                                </p>

                                <hr />

                                <h3>Products & Tracking</h3>

                                {order.items.map((item, index) => (

                                    <div
                                        key={`${order.order_id}-${item.product_id}-${index}`}
                                        style={{
                                            border: "1px solid #e5e7eb",
                                            borderRadius: "8px",
                                            padding: "18px",
                                            marginTop: "15px",
                                            background: "#f9fafb"
                                        }}
                                    >

                                        <h4>{item.product_name}</h4>

                                        <p>
                                            <strong>Quantity:</strong>{" "}
                                            {item.quantity}
                                        </p>

                                        <p>
                                            <strong>Subtotal:</strong>{" "}
                                            ₹{item.subtotal}
                                        </p>

                                        <p>
                                            <strong>Current Status:</strong>{" "}
                                            <span style={{
                                                color: getStatusColor(item.status),
                                                fontWeight: "bold"
                                            }}>
                                                {formatStatus(item.status)}
                                            </span>
                                        </p>

                                        {renderTrackingProgress(item.status)}

                                    </div>

                                ))}

                            </div>
                        ))
                    )}

                </div>
            )}

        </div>
    );
}

export default MyOrders;
