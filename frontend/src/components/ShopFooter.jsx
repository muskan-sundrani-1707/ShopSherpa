import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";

function ShopFooter() {
    return (
        <footer className="shop-footer">
            <div className="shop-footer-inner">
                <div className="brand-mark" style={{ cursor: "default" }}>
                    <div className="brand-icon">
                        <Sparkles size={19} />
                    </div>
                    <div className="brand-text">
                        <span className="brand-name" style={{ color: "#fff" }}>
                            ShopSherpa
                        </span>
                        <span className="brand-tag" style={{ color: "#a5b4fc" }}>
                            AI-Powered Commerce
                        </span>
                    </div>
                </div>

                <div className="shop-footer-links">
                    <Link to="/shop">Browse Store</Link>
                    <Link to="/shop/cart">Cart</Link>
                    <Link to="/shop/orders">Track Orders</Link>
                    <Link to="/">Merchant Portal</Link>
                    <Link to="/admin/login">Admin Console</Link>
                </div>
            </div>
            <div className="shop-footer-bottom">
                ShopSherpa — AI-Powered Shopping &amp; Product Intelligence (TF-IDF &amp; Cosine Similarity)
            </div>
        </footer>
    );
}

export default ShopFooter;
