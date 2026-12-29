import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Sparkles, ShoppingCart, Package, Store, Compass } from "lucide-react";
import { getCartCount, subscribeCart } from "../utils/cart";

function ShopNavbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const [cartCount, setCartCount] = useState(() => getCartCount());

    useEffect(() => {
        return subscribeCart((items) => setCartCount(getCartCount(items)));
    }, []);

    const isShop = location.pathname === "/shop" || location.pathname.startsWith("/shop/product");
    const isOrders = location.pathname === "/shop/orders";
    const isCart = location.pathname === "/shop/cart" || location.pathname === "/shop/checkout";

    return (
        <header className="shop-navbar">
            <div className="shop-navbar-inner">
                <div className="brand-mark" onClick={() => navigate("/shop")}>
                    <div className="brand-icon">
                        <Sparkles size={20} />
                    </div>
                    <div className="brand-text">
                        <span className="brand-name">ShopSherpa</span>
                        <span className="brand-tag">AI Shopping</span>
                    </div>
                </div>

                <nav className="shop-nav-links" aria-label="Customer navigation">
                    <button
                        type="button"
                        className={`shop-nav-btn ${isShop ? "active" : ""}`}
                        onClick={() => navigate("/shop")}
                    >
                        <Compass size={17} />
                        <span className="nav-label-text">Explore</span>
                    </button>

                    <button
                        type="button"
                        className={`shop-nav-btn ${isOrders ? "active" : ""}`}
                        onClick={() => navigate("/shop/orders")}
                    >
                        <Package size={17} />
                        <span className="nav-label-text">My Orders</span>
                    </button>

                    <button
                        type="button"
                        className="shop-nav-btn"
                        onClick={() => navigate("/")}
                        title="Merchant Portal"
                    >
                        <Store size={17} />
                        <span className="nav-label-text">Sell</span>
                    </button>

                    <button
                        type="button"
                        className={`shop-nav-btn shop-nav-cart ${isCart ? "active" : ""}`}
                        onClick={() => navigate("/shop/cart")}
                    >
                        <ShoppingCart size={17} />
                        <span className="nav-label-text">Cart</span>
                        {cartCount > 0 && (
                            <span className="cart-badge tabular">{cartCount}</span>
                        )}
                    </button>
                </nav>
            </div>
        </header>
    );
}

export default ShopNavbar;
