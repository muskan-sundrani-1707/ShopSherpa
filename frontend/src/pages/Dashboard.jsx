import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Package,
    Upload,
    History,
    Store,
    TrendingUp,
    ShoppingBag,
    User,
    Truck,
    ArrowRight
} from "lucide-react";
import api from "../services/api";
import { formatCurrency } from "../utils/cart";
import MerchantLayout from "../components/MerchantLayout";
import StatusBadge from "../components/StatusBadge";

function Dashboard() {
    const navigate = useNavigate();

    const [totalProducts, setTotalProducts] = useState("--");
    const [activeProducts, setActiveProducts] = useState("--");
    const [totalUploads, setTotalUploads] = useState("--");
    const [storeStatus, setStoreStatus] = useState("loading");
    const [ownerName, setOwnerName] = useState("Merchant");
    const [recentOrders, setRecentOrders] = useState([]);
    const [profileCompletion, setProfileCompletion] = useState(null);
    const [completedFields, setCompletedFields] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            const results = await Promise.allSettled([
                api.get("/products/"),
                api.get("/feeds/history"),
                api.get("/merchants/profile"),
                api.get("/merchants/orders")
            ]);

            if (cancelled) return;

            if (results[0].status === "fulfilled") {
                const products = results[0].value.data.products || [];
                setTotalProducts(
                    results[0].value.data.total_products ?? products.length
                );
                setActiveProducts(
                    products.filter((p) => p.status === "active").length
                );
            }

            if (results[1].status === "fulfilled") {
                const history = results[1].value.data.history || [];
                setTotalUploads(
                    results[1].value.data.total_uploads ?? history.length
                );
            }

            if (results[2].status === "fulfilled") {
                const pData =
                    results[2].value.data.profile ||
                    results[2].value.data.merchant ||
                    results[2].value.data;

                setStoreStatus(pData.status || "unavailable");
                if (pData.owner_name) setOwnerName(pData.owner_name);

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
                const completed = requiredFields.filter((f) => {
                    const val = pData[f];
                    return val !== null && val !== undefined && String(val).trim() !== "";
                }).length;

                setCompletedFields(completed);
                setProfileCompletion(Math.round((completed / requiredFields.length) * 100));
            } else {
                setStoreStatus("unavailable");
            }

            if (results[3].status === "fulfilled") {
                setRecentOrders((results[3].value.data.orders || []).slice(0, 5));
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <MerchantLayout>
            <div className="page-head">
                <div>
                    <h1>Welcome back, {ownerName}</h1>
                    <p>Monitor your catalog, incoming orders, and store onboarding.</p>
                </div>
                <div className="page-head-actions">
                    <StatusBadge status={storeStatus} />
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate("/products")}
                    >
                        <Package size={16} />
                        Manage Products
                    </button>
                </div>
            </div>

            {/* KPIs */}
            <section className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Total Products</span>
                        <div className="kpi-icon icon-brand">
                            <Package size={20} />
                        </div>
                    </div>
                    <div className="kpi-value tabular">{totalProducts}</div>
                    <span className="kpi-sub">Items in your catalog</span>
                </div>

                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Active Listings</span>
                        <div className="kpi-icon icon-green">
                            <TrendingUp size={20} />
                        </div>
                    </div>
                    <div className="kpi-value tabular">{activeProducts}</div>
                    <span className="kpi-sub">Live when store is active</span>
                </div>

                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">CSV Uploads</span>
                        <div className="kpi-icon icon-ai">
                            <Upload size={20} />
                        </div>
                    </div>
                    <div className="kpi-value tabular">{totalUploads}</div>
                    <span className="kpi-sub">Bulk imports processed</span>
                </div>

                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Store Status</span>
                        <div className="kpi-icon icon-amber">
                            <Store size={20} />
                        </div>
                    </div>
                    <div style={{ marginTop: 4 }}>
                        <StatusBadge status={storeStatus} />
                    </div>
                    <span className="kpi-sub">Admin verification state</span>
                </div>
            </section>

            {/* Profile Completion */}
            <section className="card card-pad" style={{ marginBottom: 24 }}>
                <div className="card-header" style={{ marginBottom: 4 }}>
                    <div>
                        <h2>Profile Completion</h2>
                        <p>
                            {profileCompletion === null
                                ? "Checking your merchant profile..."
                                : `${completedFields}/9 business fields completed`}
                        </p>
                    </div>
                    <strong className="tabular" style={{ fontSize: 22, color: "var(--brand)" }}>
                        {profileCompletion === null ? "--" : `${profileCompletion}%`}
                    </strong>
                </div>

                <div className="progress-track">
                    <div
                        className="progress-fill"
                        style={{ width: `${profileCompletion ?? 0}%` }}
                    />
                </div>

                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                        marginTop: 8
                    }}
                >
                    <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                        {profileCompletion === 100
                            ? "All business fields complete! Submit for admin review from your profile."
                            : "Complete your store details and submit for approval to go live."}
                    </span>
                    <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => navigate("/profile")}
                    >
                        <User size={15} />
                        Open Store Profile
                        <ArrowRight size={14} />
                    </button>
                </div>
            </section>

            {/* Quick Actions */}
            <section style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: 19, marginBottom: 14 }}>Quick Actions</h2>
                <div className="quick-grid">
                    <button
                        type="button"
                        className="quick-card"
                        onClick={() => navigate("/products")}
                    >
                        <div className="kpi-icon icon-brand">
                            <Package size={20} />
                        </div>
                        <h3>Add or Edit Products</h3>
                        <p>Manage pricing, images, descriptions, and stock levels.</p>
                    </button>

                    <button
                        type="button"
                        className="quick-card"
                        onClick={() => navigate("/orders")}
                    >
                        <div className="kpi-icon icon-green">
                            <ShoppingBag size={20} />
                        </div>
                        <h3>Manage Orders</h3>
                        <p>Update fulfillment status for customer purchases.</p>
                    </button>

                    <button
                        type="button"
                        className="quick-card"
                        onClick={() => navigate("/upload")}
                    >
                        <div className="kpi-icon icon-ai">
                            <Upload size={20} />
                        </div>
                        <h3>Bulk CSV Upload</h3>
                        <p>Import hundreds of products in one validated batch.</p>
                    </button>

                    <button
                        type="button"
                        className="quick-card"
                        onClick={() => navigate("/rules")}
                    >
                        <div className="kpi-icon icon-blue">
                            <Truck size={20} />
                        </div>
                        <h3>Delivery &amp; Returns</h3>
                        <p>Configure PIN code shipping charges and return terms.</p>
                    </button>
                </div>
            </section>

            {/* Recent Activity */}
            <section className="card card-pad">
                <div className="card-header">
                    <div>
                        <h2>Recent Orders</h2>
                        <p>Latest customer items assigned to your store</p>
                    </div>
                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate("/orders")}
                    >
                        View All
                    </button>
                </div>

                {recentOrders.length === 0 ? (
                    <div className="empty-state-card" style={{ padding: "28px 16px" }}>
                        <History size={24} />
                        <p>No customer orders yet. Once customers buy your products, they’ll show here.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Order</th>
                                    <th>Product</th>
                                    <th>Customer</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentOrders.map((order) => (
                                    <tr key={order.order_item_id}>
                                        <td className="tabular">#{order.order_id}</td>
                                        <td>
                                            <span className="cell-primary">{order.product_name}</span>
                                            <span className="cell-sub">Qty: {order.quantity}</span>
                                        </td>
                                        <td>
                                            <span className="cell-primary">{order.customer_name}</span>
                                            <span className="cell-sub">{order.customer_email}</span>
                                        </td>
                                        <td className="tabular" style={{ fontWeight: 700 }}>
                                            {formatCurrency(order.subtotal)}
                                        </td>
                                        <td>
                                            <StatusBadge status={order.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </MerchantLayout>
    );
}

export default Dashboard;
