import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Package,
    ShoppingBag,
    Upload,
    History,
    Truck,
    User,
    Settings,
    LogOut,
    Store,
    Menu,
    X,
    ExternalLink
} from "lucide-react";

const NAV_ITEMS = [
    { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { label: "Products", path: "/products", icon: Package },
    { label: "Orders", path: "/orders", icon: ShoppingBag },
    { label: "CSV Upload", path: "/upload", icon: Upload },
    { label: "Upload History", path: "/upload-history", icon: History },
    { label: "Delivery & Returns", path: "/rules", icon: Truck },
    { label: "Store Profile", path: "/profile", icon: User },
    { label: "Settings", path: "/settings", icon: Settings }
];

function MerchantLayout({ children }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem("access_token");
        if (!token) {
            navigate("/", { replace: true });
        }
    }, [navigate]);

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        navigate("/");
    };

    const go = (path) => {
        setMobileOpen(false);
        navigate(path);
    };

    return (
        <div className="saas-layout">
            <div className="saas-mobile-bar">
                <div className="brand-mark" onClick={() => go("/dashboard")}>
                    <div className="brand-icon" style={{ width: 32, height: 32 }}>
                        <Store size={17} />
                    </div>
                    <span className="saas-brand-title">ShopSherpa</span>
                </div>
                <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: "#fff" }}
                    onClick={() => setMobileOpen((v) => !v)}
                    aria-label="Toggle menu"
                >
                    {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </div>

            <div
                className={`saas-backdrop ${mobileOpen ? "open" : ""}`}
                onClick={() => setMobileOpen(false)}
            />

            <aside className={`saas-sidebar ${mobileOpen ? "open" : ""}`}>
                <div className="saas-brand">
                    <div className="brand-icon">
                        <Store size={20} />
                    </div>
                    <div>
                        <div className="saas-brand-title">ShopSherpa</div>
                        <div className="saas-brand-sub">Merchant Studio</div>
                    </div>
                </div>

                <div className="saas-nav-label">Management</div>
                <nav className="saas-nav" aria-label="Merchant navigation">
                    {NAV_ITEMS.map(({ label, path, icon: Icon }) => (
                        <button
                            key={path}
                            type="button"
                            className={`saas-nav-item ${
                                location.pathname === path ? "active" : ""
                            }`}
                            onClick={() => go(path)}
                        >
                            <Icon size={18} />
                            <span>{label}</span>
                        </button>
                    ))}
                </nav>

                <div className="saas-sidebar-footer">
                    <button
                        type="button"
                        className="saas-nav-item"
                        onClick={() => go("/shop")}
                    >
                        <ExternalLink size={17} />
                        <span>View Storefront</span>
                    </button>
                    <button
                        type="button"
                        className="saas-nav-item"
                        onClick={handleLogout}
                    >
                        <LogOut size={17} />
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            <main className="saas-main">{children}</main>
        </div>
    );
}

export default MerchantLayout;
