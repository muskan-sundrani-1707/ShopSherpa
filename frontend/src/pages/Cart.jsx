
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    ShoppingCart,
    Trash2,
    Plus,
    Minus
} from "lucide-react";

function Cart() {
    const navigate = useNavigate();

    const [cart, setCart] = useState([]);

    useEffect(() => {
        const savedCart = JSON.parse(
            localStorage.getItem("shopsherpa_cart") || "[]"
        );

        setCart(savedCart);
    }, []);

    const updateCart = (updatedCart) => {
        setCart(updatedCart);

        localStorage.setItem(
            "shopsherpa_cart",
            JSON.stringify(updatedCart)
        );
    };

    const increaseQuantity = (productId) => {
        const updatedCart = cart.map((item) => {
            if (item.id === productId) {
                if (item.quantity >= item.stock_quantity) {
                    alert("Available stock limit reached.");
                    return item;
                }

                return {
                    ...item,
                    quantity: item.quantity + 1
                };
            }

            return item;
        });

        updateCart(updatedCart);
    };

    const decreaseQuantity = (productId) => {
        const updatedCart = cart.map((item) => {
            if (item.id === productId) {
                return {
                    ...item,
                    quantity: item.quantity - 1
                };
            }

            return item;
        }).filter(item => item.quantity > 0);

        updateCart(updatedCart);
    };

    const removeItem = (productId) => {
        const updatedCart = cart.filter(
            item => item.id !== productId
        );

        updateCart(updatedCart);
    };

    const totalAmount = cart.reduce(
        (total, item) =>
            total + Number(item.price) * item.quantity,
        0
    );

    return (
        <div className="customer-search-page">

            <button
                className="customer-back-button"
                onClick={() => navigate("/shop")}
            >
                <ArrowLeft size={18} />
                Continue Shopping
            </button>

            <div className="customer-cart-page">

                <h1>
                    <ShoppingCart size={28} />
                    My Cart ({cart.length} items)
                </h1>

                {cart.length === 0 ? (

                    <div className="customer-cart-empty">
                        <ShoppingCart size={55} />

                        <h2>Your cart is empty</h2>

                        <p>
                            Looks like you haven't added anything to your cart yet.
                        </p>

                        <button onClick={() => navigate("/shop")}>
                            Continue Shopping
                        </button>
                    </div>

                ) : (

                    <div className="customer-cart-content">

                        <div className="customer-cart-items">

                            {cart.map((item) => (

                                <div
                                    className="customer-cart-item"
                                    key={item.id}
                                >

                                    <div className="customer-cart-item-image">
                                        {item.image_url ? (
                                            <img
                                                src={item.image_url}
                                                alt={item.name}
                                            />
                                        ) : (
                                            <ShoppingCart size={35} />
                                        )}
                                    </div>

                                    <div className="customer-cart-item-info">

                                        <h3>{item.name}</h3>

                                        <p>
                                            ₹{Number(item.price).toLocaleString("en-IN")}
                                        </p>

                                        <div className="customer-cart-quantity">

                                            <button
                                                onClick={() =>
                                                    decreaseQuantity(item.id)
                                                }
                                            >
                                                <Minus size={16} />
                                            </button>

                                            <span>{item.quantity}</span>

                                            <button
                                                onClick={() =>
                                                    increaseQuantity(item.id)
                                                }
                                                disabled={
                                                    item.quantity >= item.stock_quantity
                                                }
                                            >
                                                <Plus size={16} />
                                            </button>

                                        </div>

                                        <p>
                                            Subtotal: ₹
                                            {(Number(item.price) * item.quantity)
                                                .toLocaleString("en-IN")}
                                        </p>

                                    </div>

                                    <button
                                        className="customer-cart-remove"
                                        onClick={() => removeItem(item.id)}
                                        title="Remove item"
                                    >
                                        <Trash2 size={19} />
                                    </button>

                                </div>

                            ))}

                        </div>

                        <div className="customer-cart-summary">

                            <h2>Order Summary</h2>

                            <p>
                                Total Items: {cart.reduce(
                                    (total, item) => total + item.quantity,
                                    0
                                )}
                            </p>

                            <h3>
                                Total: ₹{totalAmount.toLocaleString("en-IN")}
                            </h3>
<button
    onClick={() => navigate("/shop/checkout")}
>
    Proceed to Checkout
</button>

                        </div>

                    </div>

                )}

            </div>

        </div>
    );
}

export default Cart;
