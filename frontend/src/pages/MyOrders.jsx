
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

    const requestOTP = async () => {

        try {
            setLoading(true);
            setMessage("");

            await api.post("/orders/request-otp", {
                email
            });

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
                {
                    email,
                    otp
                }
            );

            const token =
                response.data.verification_token;

            setVerificationToken(token);
            setVerified(true);

            setMessage("Email verified successfully!");

            await fetchOrders(token);

        } catch (error) {

            setMessage(
                error.response?.data?.error ||
                "OTP verification failed"
            );

        } finally {
            setLoading(false);
        }
    };

    const fetchOrders = async (token) => {

        try {

            const response = await api.get(
                "/orders/my-orders",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setOrders(response.data.orders);

        } catch (error) {

            setMessage(
                error.response?.data?.error ||
                "Unable to fetch orders"
            );

        }
    };

    return (
        <div style={{
            maxWidth: "900px",
            margin: "40px auto",
            padding: "20px"
        }}>

            <h1>My Orders</h1>

            {!verified && (
                <div>

                    <label>Email Address</label>

                    <input
                        type="email"
                        placeholder="Enter your checkout email"
                        value={email}
                        onChange={(e) =>
                            setEmail(e.target.value)
                        }
                        style={{
                            display: "block",
                            width: "100%",
                            padding: "12px",
                            margin: "10px 0"
                        }}
                    />

                    {!otpSent && (
                        <button
                            onClick={requestOTP}
                            disabled={loading || !email}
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
                                        e.target.value.replace(
                                            /\D/g, ""
                                        )
                                    )
                                }
                                style={{
                                    display: "block",
                                    width: "100%",
                                    padding: "12px",
                                    margin: "10px 0"
                                }}
                            />

                            <button
                                onClick={verifyOTP}
                                disabled={
                                    loading || otp.length !== 6
                                }
                            >
                                {loading
                                    ? "Verifying..."
                                    : "Verify OTP"}
                            </button>
                        </>
                    )}

                </div>
            )}

            {message && (
                <p>{message}</p>
            )}

            {verified && (
                <div>

                    <h2>Your Order History</h2>

                    {orders.length === 0 ? (
                        <p>No previous orders found.</p>
                    ) : (

                        orders.map((order) => (

                            <div
                                key={order.order_id}
                                style={{
                                    border: "1px solid #ddd",
                                    padding: "18px",
                                    margin: "15px 0",
                                    borderRadius: "8px"
                                }}
                            >

                                <h3>
                                    Order #{order.order_id}
                                </h3>

                                <p>
                                    Status: {order.status}
                                </p>

                                <p>
                                    Total: ₹{order.total_amount}
                                </p>

                                <p>
                                    Date: {order.created_at
                                        ? new Date(
                                            order.created_at
                                        ).toLocaleString()
                                        : "N/A"}
                                </p>

                                <h4>Items</h4>

                                {order.items.map((item, index) => (

                                    <p key={index}>
                                        {item.product_name}
                                        {" × "}
                                        {item.quantity}
                                        {" — ₹"}
                                        {item.subtotal}
                                    </p>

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
