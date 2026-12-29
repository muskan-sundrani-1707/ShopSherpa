import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Store,
    Users,
    CheckCircle2,
    XCircle,
    RefreshCw,
    Eye,
    Package,
    ShoppingBag
} from "lucide-react";
import { adminApi } from "../services/api";
import AdminLayout from "../components/AdminLayout";
import StatusBadge from "../components/StatusBadge";
import FeedbackBanner from "../components/FeedbackBanner";

function AdminDashboard() {
    const navigate = useNavigate();

    const [stats, setStats] = useState({});
    const [merchants, setMerchants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionId, setActionId] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [error, setError] = useState("");

    const fetchDashboardData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [dashboardRes, merchantsRes] = await Promise.all([
                adminApi.get("/admin/dashboard"),
                adminApi.get("/admin/merchants/pending")
            ]);

            setStats(dashboardRes.data);
            setMerchants(merchantsRes.data.merchants || []);
        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin/login");
                return;
            }
            setError(
                err.response?.data?.error || "Unable to load dashboard data."
            );
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    useEffect(() => {
        let active = true;
        const token = sessionStorage.getItem("admin_access_token");
        if (!token) {
            navigate("/admin/login");
            return;
        }

        Promise.all([
            adminApi.get("/admin/dashboard"),
            adminApi.get("/admin/merchants/pending")
        ])
            .then(([dRes, mRes]) => {
                if (!active) return;
                setStats(dRes.data);
                setMerchants(mRes.data.merchants || []);
            })
            .catch((err) => {
                if (!active) return;
                if (err.response?.status === 401 || err.response?.status === 403) {
                    sessionStorage.removeItem("admin_access_token");
                    navigate("/admin/login");
                    return;
                }
                setError(
                    err.response?.data?.error || "Unable to load dashboard data."
                );
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [navigate]);

    const handleMerchantDecision = async (merchantId, action) => {
        try {
            setActionId(merchantId);
            setFeedback(null);
            setError("");

            const response = await adminApi.post(
                `/admin/merchants/${merchantId}/${action}`,
                {}
            );

            setFeedback({
                type: action === "approve" ? "success" : "warning",
                message:
                    response.data?.message ||
                    (action === "approve"
                        ? "Merchant approved successfully."
                        : "Merchant application rejected.")
            });

            await fetchDashboardData();
        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin/login");
                return;
            }
            setError(err.response?.data?.error || `Unable to ${action} merchant.`);
        } finally {
            setActionId(null);
        }
    };

    const counts = stats.merchant_counts || {};
    const platformStats = stats.platform_stats || {};

    const totalMerchants =
        counts.total ??
        ((counts.registered || 0) +
            (counts.details_complete || 0) +
            (counts.under_review || 0) +
            (counts.active || 0) +
            (counts.inactive || 0) +
            (counts.rejected || 0));

    return (
        <AdminLayout>
            <div className="page-head">
                <div>
                    <h1>Platform Dashboard</h1>
                    <p>Monitor merchant onboarding, catalog health, and customer orders.</p>
                </div>
                <div className="page-head-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={fetchDashboardData}
                        disabled={loading}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate("/admin/merchants")}
                    >
                        <Store size={16} />
                        All Merchants
                    </button>
                </div>
            </div>

            {feedback && (
                <FeedbackBanner
                    type={feedback.type}
                    message={feedback.message}
                    onDismiss={() => setFeedback(null)}
                />
            )}

            {error && (
                <FeedbackBanner
                    type="error"
                    message={error}
                    onDismiss={() => setError("")}
                />
            )}

            {/* KPIs */}
            <section className="kpi-grid">
                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Total Merchants</span>
                        <div className="kpi-icon icon-brand"><Store size={20} /></div>
                    </div>
                    <div className="kpi-value tabular">{loading ? "--" : totalMerchants}</div>
                    <span className="kpi-sub">
                        {counts.inactive || 0} inactive • {counts.rejected || 0} rejected
                    </span>
                </div>

                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Pending Review</span>
                        <div className="kpi-icon icon-amber"><Users size={20} /></div>
                    </div>
                    <div className="kpi-value tabular">
                        {loading ? "--" : counts.under_review || 0}
                    </div>
                    <span className="kpi-sub">Awaiting operator decision</span>
                </div>

                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Active Stores</span>
                        <div className="kpi-icon icon-green"><CheckCircle2 size={20} /></div>
                    </div>
                    <div className="kpi-value tabular">{loading ? "--" : counts.active || 0}</div>
                    <span className="kpi-sub">Visible on storefront</span>
                </div>

                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Catalog &amp; Orders</span>
                        <div className="kpi-icon icon-ai"><Package size={20} /></div>
                    </div>
                    <div className="kpi-value tabular">
                        {loading ? "--" : platformStats.active_products ?? 0}
                    </div>
                    <span className="kpi-sub" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <ShoppingBag size={12} />
                        {platformStats.total_orders ?? 0} total orders
                    </span>
                </div>
            </section>

            {/* Pending Merchant Applications */}
            <section className="card card-pad">
                <div className="card-header">
                    <div>
                        <h2>Pending Merchant Applications</h2>
                        <p>Inspect store rules and approve or reject onboarding requests.</p>
                    </div>
                    <StatusBadge
                        variant={merchants.length > 0 ? "status-warning" : "status-success"}
                        label={`${merchants.length} Pending`}
                    />
                </div>

                {loading ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="skeleton" style={{ height: 54 }} />
                        ))}
                    </div>
                ) : merchants.length === 0 ? (
                    <div className="empty-state-card" style={{ padding: "36px 20px" }}>
                        <div className="empty-state-icon" style={{ background: "var(--success-bg)", color: "var(--success)" }}>
                            <CheckCircle2 size={28} />
                        </div>
                        <h3>All caught up!</h3>
                        <p>No merchant applications are currently waiting for review.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Owner</th>
                                    <th>Store / Legal Name</th>
                                    <th>Contact</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {merchants.map((merchant) => (
                                    <tr key={merchant.id}>
                                        <td>
                                            <span className="cell-primary">
                                                {merchant.owner_name || "—"}
                                            </span>
                                            <span className="cell-sub">{merchant.email}</span>
                                        </td>
                                        <td>
                                            <span className="cell-primary">
                                                {merchant.trade_name || merchant.legal_name || "—"}
                                            </span>
                                            <span className="cell-sub">{merchant.legal_name}</span>
                                        </td>
                                        <td>
                                            <span className="cell-primary">
                                                {merchant.support_phone || "—"}
                                            </span>
                                            <span className="cell-sub">PIN: {merchant.pin_code}</span>
                                        </td>
                                        <td>
                                            <StatusBadge status={merchant.status} />
                                        </td>
                                        <td>
                                            <div className="row-actions">
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={() =>
                                                        navigate(`/admin/merchants/${merchant.id}`)
                                                    }
                                                >
                                                    <Eye size={14} />
                                                    Details
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-success btn-sm"
                                                    disabled={actionId === merchant.id}
                                                    onClick={() =>
                                                        handleMerchantDecision(merchant.id, "approve")
                                                    }
                                                >
                                                    <CheckCircle2 size={14} />
                                                    {actionId === merchant.id ? "Working..." : "Approve"}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-danger btn-sm"
                                                    disabled={actionId === merchant.id}
                                                    onClick={() =>
                                                        handleMerchantDecision(merchant.id, "reject")
                                                    }
                                                >
                                                    <XCircle size={14} />
                                                    Reject
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </AdminLayout>
    );
}

export default AdminDashboard;
