import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Store,
    ShieldCheck,
    LogOut,
    Menu,
    X,
    ExternalLink
} from "lucide-react";

const ADMIN_NAV = [
    { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    { label: "All Merchants", path: "/admin/merchants", icon: Store }
];

function AdminLayout({ children }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        const token = sessionStorage.getItem("admin_access_token");
        if (!token) {
            navigate("/admin/login", { replace: true });
        }
    }, [navigate]);

    const handleLogout = () => {
        sessionStorage.removeItem("admin_access_token");
        navigate("/admin/login");
    };

    const go = (path) => {
        setMobileOpen(false);
        navigate(path);
    };

    return (
        <div className="saas-layout">
            <div className="saas-mobile-bar">
                <div className="brand-mark" onClick={() => go("/admin/dashboard")}>
                    <div className="brand-icon" style={{ width: 32, height: 32 }}>
                        <ShieldCheck size={17} />
                    </div>
                    <span className="saas-brand-title">Admin Console</span>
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
                        <ShieldCheck size={20} />
                    </div>
                    <div>
                        <div className="saas-brand-title">ShopSherpa</div>
                        <div className="saas-brand-sub">Admin Console</div>
                    </div>
                </div>

                <div className="saas-nav-label">Platform</div>
                <nav className="saas-nav" aria-label="Admin navigation">
                    {ADMIN_NAV.map(({ label, path, icon: Icon }) => {
                        const isActive =
                            path === "/admin/merchants"
                                ? location.pathname.startsWith("/admin/merchants")
                                : location.pathname === path;
                        return (
                            <button
                                key={path}
                                type="button"
                                className={`saas-nav-item ${isActive ? "active" : ""}`}
                                onClick={() => go(path)}
                            >
                                <Icon size={18} />
                                <span>{label}</span>
                            </button>
                        );
                    })}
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

export default AdminLayout;
