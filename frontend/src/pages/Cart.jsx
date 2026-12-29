import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    ShoppingCart,
    Trash2,
    Plus,
    Minus,
    ShoppingBag,
    ArrowRight
} from "lucide-react";
import { readCart, writeCart, formatCurrency } from "../utils/cart";
import ShopNavbar from "../components/ShopNavbar";
import ShopFooter from "../components/ShopFooter";
import FeedbackBanner from "../components/FeedbackBanner";

function Cart() {
    const navigate = useNavigate();
    const [cart, setCart] = useState(() => readCart());
    const [brokenImgs, setBrokenImgs] = useState({});
    const [feedback, setFeedback] = useState(null);

    const updateCart = (updatedCart) => {
        setCart(updatedCart);
        writeCart(updatedCart);
    };

    const increaseQuantity = (productId) => {
        const updatedCart = cart.map((item) => {
            if (item.id === productId) {
                if (item.quantity >= item.stock_quantity) {
                    setFeedback({
                        type: "warning",
                        message: `Available stock limit reached for ${item.name}.`
                    });
                    return item;
                }
                return { ...item, quantity: item.quantity + 1 };
            }
            return item;
        });

        updateCart(updatedCart);
    };

    const decreaseQuantity = (productId) => {
        const updatedCart = cart
            .map((item) =>
                item.id === productId
                    ? { ...item, quantity: item.quantity - 1 }
                    : item
            )
            .filter((item) => item.quantity > 0);

        updateCart(updatedCart);
    };

    const removeItem = (productId) => {
        const target = cart.find((item) => item.id === productId);
        updateCart(cart.filter((item) => item.id !== productId));
        if (target) {
            setFeedback({
                type: "info",
                message: `Removed ${target.name} from your cart.`
            });
        }
    };

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = cart.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0
    );

    return (
        <div className="shop-shell">
            <ShopNavbar />

            <main className="shop-container">
                <div className="page-head">
                    <div>
                        <h1>Shopping Cart</h1>
                        <p>
                            {cart.length === 0
                                ? "Your cart is currently empty."
                                : `${totalItems} item${totalItems === 1 ? "" : "s"} ready for checkout.`}
                        </p>
                    </div>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate("/shop")}
                    >
                        <ArrowLeft size={16} />
                        Continue Shopping
                    </button>
                </div>

                {feedback && (
                    <FeedbackBanner
                        type={feedback.type}
                        message={feedback.message}
                        onDismiss={() => setFeedback(null)}
                    />
                )}

                {cart.length === 0 ? (
                    <div className="empty-state-card">
                        <div className="empty-state-icon">
                            <ShoppingCart size={30} />
                        </div>
                        <h2>Your cart is empty</h2>
                        <p>
                            Explore products from verified merchants and add your favorites
                            to start checking out.
                        </p>
                        <button
                            type="button"
                            className="btn btn-primary btn-lg"
                            onClick={() => navigate("/shop")}
                        >
                            Explore Products
                            <ArrowRight size={17} />
                        </button>
                    </div>
                ) : (
                    <div className="two-col-layout">
                        <div className="cart-list">
                            {cart.map((item) => (
                                <div className="cart-item" key={item.id}>
                                    <div
                                        className="cart-item-img"
                                        style={{ cursor: "pointer" }}
                                        onClick={() => navigate(`/shop/product/${item.id}`)}
                                    >
                                        {item.image_url && !brokenImgs[item.id] ? (
                                            <img
                                                src={item.image_url}
                                                alt={item.name}
                                                onError={() =>
                                                    setBrokenImgs((prev) => ({
                                                        ...prev,
                                                        [item.id]: true
                                                    }))
                                                }
                                            />
                                        ) : (
                                            <ShoppingBag size={30} />
                                        )}
                                    </div>

                                    <div className="cart-item-body">
                                        <h3
                                            style={{ cursor: "pointer" }}
                                            onClick={() => navigate(`/shop/product/${item.id}`)}
                                        >
                                            {item.name}
                                        </h3>
                                        <p className="cart-item-price tabular">
                                            {formatCurrency(item.price)} each •{" "}
                                            {item.stock_quantity} in stock
                                        </p>

                                        <div className="cart-item-controls">
                                            <div className="qty-stepper">
                                                <button
                                                    type="button"
                                                    onClick={() => decreaseQuantity(item.id)}
                                                    aria-label={`Decrease quantity of ${item.name}`}
                                                >
                                                    <Minus size={14} />
                                                </button>
                                                <span className="tabular">{item.quantity}</span>
                                                <button
                                                    type="button"
                                                    disabled={item.quantity >= item.stock_quantity}
                                                    onClick={() => increaseQuantity(item.id)}
                                                    aria-label={`Increase quantity of ${item.name}`}
                                                >
                                                    <Plus size={14} />
                                                </button>
                                            </div>

                                            <strong className="tabular" style={{ fontSize: 16 }}>
                                                {formatCurrency(Number(item.price) * item.quantity)}
                                            </strong>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="btn btn-danger btn-sm"
                                        onClick={() => removeItem(item.id)}
                                        title="Remove item"
                                    >
                                        <Trash2 size={15} />
                                        Remove
                                    </button>
                                </div>
                            ))}
                        </div>

                        <aside className="summary-card">
                            <h2 style={{ fontSize: 20, marginBottom: 14 }}>Order Summary</h2>

                            <div className="summary-row">
                                <span>Items ({totalItems})</span>
                                <span className="tabular">{formatCurrency(totalAmount)}</span>
                            </div>
                            <div className="summary-row">
                                <span>Estimated Shipping</span>
                                <span style={{ color: "var(--success)", fontWeight: 600 }}>
                                    Calculated by seller
                                </span>
                            </div>

                            <div className="summary-total">
                                <span>Total</span>
                                <span className="tabular">{formatCurrency(totalAmount)}</span>
                            </div>

                            <button
                                type="button"
                                className="btn btn-primary btn-lg btn-block"
                                style={{ marginTop: 20 }}
                                onClick={() => navigate("/shop/checkout")}
                            >
                                Proceed to Checkout
                                <ArrowRight size={17} />
                            </button>
                        </aside>
                    </div>
                )}
            </main>

            <ShopFooter />
        </div>
    );
}

export default Cart;
