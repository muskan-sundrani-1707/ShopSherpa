
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ShoppingBag, CheckCircle } from "lucide-react";
import api from "../services/api";

function Checkout() {
    const navigate = useNavigate();

    const [cart, setCart] = useState([]);
    const [loading, setLoading] = useState(false);
    const [order, setOrder] = useState(null);

    const [formData, setFormData] = useState({
        customer_name: "",
        customer_email: "",
        customer_phone: "",
        delivery_address: "",
        pin_code: ""
    });

    useEffect(() => {
        const savedCart = JSON.parse(
            localStorage.getItem("shopsherpa_cart") || "[]"
        );

        setCart(savedCart);
    }, []);

    const totalAmount = cart.reduce(
        (total, item) =>
            total + Number(item.price) * item.quantity,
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

        if (cart.length === 0) {
            alert("Your cart is empty.");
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

            localStorage.removeItem("shopsherpa_cart");
            setCart([]);

        } catch (error) {
            alert(
                error.response?.data?.error ||
                "Unable to place order. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    if (order) {
        return (
            <div className="customer-search-page">
                <div className="customer-cart-page">
                    <div style={{ textAlign: "center", padding: "40px" }}>
                        <CheckCircle
                            size={65}
                            color="green"
                        />

                        <h1>Order Placed Successfully!</h1>

                        <p>Thank you for shopping with ShopSherpa.</p>

                        <h2>Order ID: #{order.order_id}</h2>

                        <h2>
                            Total Amount: ₹
                            {Number(order.total_amount).toLocaleString("en-IN")}
                        </h2>

                        <p>Status: {order.status}</p>

                        <button onClick={() => navigate("/shop")}>
                            Continue Shopping
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="customer-search-page">

            <button
                className="customer-back-button"
                onClick={() => navigate("/shop/cart")}
            >
                <ArrowLeft size={18} />
                Back to Cart
            </button>

            <div className="customer-cart-page">

                <h1>
                    <ShoppingBag size={28} />
                    Checkout
                </h1>

                {cart.length === 0 ? (
                    <div className="customer-cart-empty">
                        <h2>Your cart is empty</h2>

                        <button onClick={() => navigate("/shop")}>
                            Continue Shopping
                        </button>
                    </div>
                ) : (
                    <div className="customer-cart-content">

                        <form
                            className="customer-cart-summary"
                            onSubmit={handlePlaceOrder}
                        >

                            <h2>Delivery Details</h2>

                            <input
                                type="text"
                                name="customer_name"
                                placeholder="Full Name"
                                value={formData.customer_name}
                                onChange={handleChange}
                                maxLength={150}
                                required
                            />

                            <input
                                type="email"
                                name="customer_email"
                                placeholder="Email Address"
                                value={formData.customer_email}
                                onChange={handleChange}
                                maxLength={150}
                                required
                            />

                            <input
                                type="tel"
                                name="customer_phone"
                                placeholder="Phone Number"
                                value={formData.customer_phone}
                                onChange={handleChange}
                                maxLength={15}
                                required
                            />

                            <textarea
                                name="delivery_address"
                                placeholder="Complete Delivery Address"
                                value={formData.delivery_address}
                                onChange={handleChange}
                                required
                            />

                            <input
                                type="text"
                                name="pin_code"
                                placeholder="6-digit PIN Code"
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

                            <button
                                type="submit"
                                disabled={loading}
                            >
                                {loading
                                    ? "Placing Order..."
                                    : "Place Order"}
                            </button>

                        </form>

                        <div className="customer-cart-summary">

                            <h2>Order Summary</h2>

                            {cart.map((item) => (
                                <p key={item.id}>
                                    {item.name} × {item.quantity}
                                    <br />
                                    ₹
                                    {(
                                        Number(item.price) * item.quantity
                                    ).toLocaleString("en-IN")}
                                </p>
                            ))}

                            <h3>
                                Total: ₹
                                {totalAmount.toLocaleString("en-IN")}
                            </h3>

                        </div>

                    </div>
                )}

            </div>
        </div>
    );
}

export default Checkout;
