
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    LayoutDashboard,
    Package,
    Upload,
    History,
    Settings,
    Store,
    TrendingUp,
    ShoppingBag,
    User,
    Truck
} from "lucide-react";

import api from "../services/api";

function Dashboard() {
    const navigate = useNavigate();

    const [totalProducts, setTotalProducts] = useState("--");
    const [totalUploads, setTotalUploads] = useState("--");
    const [activeProducts, setActiveProducts] = useState("--");
    const [storeStatus, setStoreStatus] = useState("Loading...");

    const [profileCompletion, setProfileCompletion] = useState(null);
    const [completedFields, setCompletedFields] = useState(0);

    useEffect(() => {
        const fetchDashboardData = async () => {

            const results = await Promise.allSettled([
                api.get("/products/"),
                api.get("/feeds/history"),
                api.get("/merchants/profile")
            ]);

            // Products Data
            if (results[0].status === "fulfilled") {
                const productsResponse = results[0].value;
                const products = productsResponse.data.products || [];

                setTotalProducts(
                    productsResponse.data.total ?? products.length
                );

                setActiveProducts(
                    products.filter(
                        product => product.status === "active"
                    ).length
                );
            } else {
                console.error("Products error:", results[0].reason);
            }

            // Upload History Data
            if (results[1].status === "fulfilled") {
                const historyResponse = results[1].value;
                const history = historyResponse.data.history || [];

                setTotalUploads(
                    historyResponse.data.total_uploads ?? history.length
                );
            } else {
                console.error("Upload history error:", results[1].reason);
            }

            // Merchant Profile Data
            if (results[2].status === "fulfilled") {
                const profileResponse = results[2].value;

                const profileData =
                    profileResponse.data.profile ||
                    profileResponse.data.merchant ||
                    profileResponse.data;

                const status = profileData.status;

                setStoreStatus(status || "Unavailable");

                // Profile Completion
                const requiredFields = [
                    "owner_name",
                    "email",
                    "legal_name",
                    "trade_name",
                    "gstin",
                    "address",
                    "pin_code",
                    "support_email",
                    "support_phone"
                ];

                const completed = requiredFields.filter(field => {
                    const value = profileData[field];

                    return (
                        value !== null &&
                        value !== undefined &&
                        String(value).trim() !== ""
                    );
                }).length;

                const percentage = Math.round(
                    (completed / requiredFields.length) * 100
                );

                setCompletedFields(completed);
                setProfileCompletion(percentage);

            } else {
                console.error(
                    "Merchant profile error:",
                    results[2].reason
                );

                setStoreStatus("Unavailable");
            }
        };

        fetchDashboardData();
    }, []);

    return (
        <div className="dashboard-container">

            {/* Sidebar */}
            <aside className="sidebar">

                <div className="sidebar-logo">
                    <Store size={28} />
                    <h2>ShopSherpa</h2>
                </div>

                <nav className="sidebar-menu">

                    <div
                        className="menu-item active"
                        onClick={() => navigate("/dashboard")}
                    >
                        <LayoutDashboard size={20} />
                        <span>Dashboard</span>
                    </div>

                    <div
                        className="menu-item"
                        onClick={() => navigate("/products")}
                    >
                        <Package size={20} />
                        <span>Products</span>
                    </div>

                    {/* Manage Orders */}
                    <div
                        className="menu-item"
                        onClick={() => navigate("/orders")}
                    >
                        <ShoppingBag size={20} />
                        <span>Manage Orders</span>
                    </div>

                    <div
                        className="menu-item"
                        onClick={() => navigate("/upload")}
                    >
                        <Upload size={20} />
                        <span>CSV Upload</span>
                    </div>

                    <div
                        className="menu-item"
                        onClick={() => navigate("/upload-history")}
                    >
                        <History size={20} />
                        <span>Upload History</span>
                    </div>

                    <div
                        className="menu-item"
                        onClick={() => navigate("/rules")}
                    >
                        <Truck size={20} />
                        <span>Delivery & Return Rules</span>
                    </div>

                    <div
                        className="menu-item"
                        onClick={() => navigate("/profile")}
                    >
                        <User size={20} />
                        <span>My Profile</span>
                    </div>

                    <div
                        className="menu-item"
                        onClick={() => navigate("/settings")}
                    >
                        <Settings size={20} />
                        <span>Settings</span>
                    </div>

                </nav>
            </aside>

            {/* Main Content */}
            <main className="dashboard-main">

                <header className="dashboard-header">

                    <div>
                        <h1>Dashboard</h1>
                        <p>Welcome back to your merchant portal!</p>
                    </div>

                    <div
                        className="profile-avatar"
                        onClick={() => navigate("/profile")}
                        title="Open Profile"
                        style={{ cursor: "pointer" }}
                    >
                        M
                    </div>

                </header>

                {/* Statistics */}
                <section className="stats-grid">

                    <div className="stat-card">
                        <div className="stat-icon">
                            <Package />
                        </div>
                        <h3>Total Products</h3>
                        <h2>{totalProducts}</h2>
                        <p>Products in catalogue</p>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon">
                            <ShoppingBag />
                        </div>
                        <h3>Total Uploads</h3>
                        <h2>{totalUploads}</h2>
                        <p>CSV uploads completed</p>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon">
                            <TrendingUp />
                        </div>
                        <h3>Active Products</h3>
                        <h2>{activeProducts}</h2>
                        <p>Currently available</p>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon">
                            <Store />
                        </div>
                        <h3>Store Status</h3>
                        <h2>{storeStatus}</h2>
                        <p>Current merchant status</p>
                    </div>

                </section>

                {/* Profile Completion */}
                <section className="profile-completion-card">

                    <div className="profile-completion-header">
                        <div>
                            <h2>Profile Completion</h2>
                            <p>
                                Complete your merchant profile
                                to keep your store information updated.
                            </p>
                        </div>

                        <User size={30} />
                    </div>

                    <div className="profile-progress-info">

                        <span>
                            {profileCompletion === null
                                ? "Loading..."
                                : `${completedFields}/9 fields completed`}
                        </span>

                        <strong>
                            {profileCompletion === null
                                ? "--"
                                : `${profileCompletion}%`}
                        </strong>

                    </div>

                    <div className="profile-progress-track">
                        <div
                            className="profile-progress-fill"
                            style={{
                                width: `${profileCompletion ?? 0}%`
                            }}
                        ></div>
                    </div>

                    <div className="profile-completion-footer">

                        <p>
                            {profileCompletion === null
                                ? "Fetching profile details..."
                                : profileCompletion === 100
                                    ? "Your merchant profile is complete!"
                                    : "Some profile details are still missing."}
                        </p>

                        <button
                            onClick={() => navigate("/profile")}
                        >
                            Complete Profile
                        </button>

                    </div>

                </section>

                {/* Quick Actions */}
                <section className="quick-actions">

                    <h2>Quick Actions</h2>

                    <div className="actions-grid">

                        <div
                            className="action-card"
                            onClick={() => navigate("/products")}
                            style={{ cursor: "pointer" }}
                        >
                            <Package size={28} />
                            <h3>Manage Products</h3>
                            <p>Add, edit and manage your products.</p>
                        </div>

                        <div
                            className="action-card"
                            onClick={() => navigate("/orders")}
                            style={{ cursor: "pointer" }}
                        >
                            <ShoppingBag size={28} />
                            <h3>Manage Orders</h3>
                            <p>View customer orders and update order status.</p>
                        </div>

                        <div
                            className="action-card"
                            onClick={() => navigate("/upload")}
                            style={{ cursor: "pointer" }}
                        >
                            <Upload size={28} />
                            <h3>Upload CSV</h3>
                            <p>Upload multiple products at once.</p>
                        </div>

                        <div
                            className="action-card"
                            onClick={() => navigate("/upload-history")}
                            style={{ cursor: "pointer" }}
                        >
                            <History size={28} />
                            <h3>Upload History</h3>
                            <p>View your previous CSV uploads.</p>
                        </div>

                    </div>
                </section>

                {/* Recent Activity */}
                <section className="recent-activity">

                    <h2>Recent Activity</h2>

                    <div className="activity-empty">
                        <History size={35} />
                        <p>No recent activity yet.</p>
                    </div>

                </section>

            </main>
        </div>
    );
}

export default Dashboard;
