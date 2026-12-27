
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
    LayoutDashboard,
    Store,
    Users,
    CheckCircle,
    LogOut,
    ShieldCheck,
    RefreshCw
} from "lucide-react";

function AdminDashboard() {
    const navigate = useNavigate();

    const [stats, setStats] = useState({});
    const [merchants, setMerchants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const getHeaders = () => {
        const token = sessionStorage.getItem("admin_access_token");

        return {
            Authorization: `Bearer ${token}`
        };
    };

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            setError("");

            const token = sessionStorage.getItem("admin_access_token");

            if (!token) {
                navigate("/admin/login");
                return;
            }

            const [dashboardResponse, merchantsResponse] =
                await Promise.all([
                    axios.get(
                        "http://127.0.0.1:5000/api/admin/dashboard",
                        { headers: getHeaders() }
                    ),
                    axios.get(
                        "http://127.0.0.1:5000/api/admin/merchants/pending",
                        { headers: getHeaders() }
                    )
                ]);

            setStats(dashboardResponse.data);
            setMerchants(merchantsResponse.data.merchants || []);

        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin/login");
                return;
            }

            setError(
                err.response?.data?.error ||
                "Unable to load dashboard data."
            );
        } finally {
            setLoading(false);
        }
    };

    const approveMerchant = async (merchantId) => {
        try {
            await axios.post(
                `http://127.0.0.1:5000/api/admin/merchants/${merchantId}/approve`,
                {},
                { headers: getHeaders() }
            );

            fetchDashboardData();

        } catch (err) {
            alert(
                err.response?.data?.error ||
                "Unable to approve merchant."
            );
        }
    };

    const handleLogout = () => {
        sessionStorage.removeItem("admin_access_token");
        navigate("/admin/login");
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    if (loading) {
        return <div className="admin-loading">Loading dashboard...</div>;
    }

    const counts = stats.merchant_counts || {};

    const totalMerchants =
        (counts.registered || 0) +
        (counts.details_complete || 0) +
        (counts.under_review || 0) +
        (counts.active || 0);

    return (
        <div className="admin-dashboard">

            <aside className="admin-sidebar">

                <div className="admin-brand">
                    <ShieldCheck size={28} />
                    <span>ShopSherpa</span>
                </div>

                <button
                    className="admin-menu-item"
                    onClick={() => navigate("/admin/dashboard")}
                >
                    <LayoutDashboard size={19} />
                    Dashboard
                </button>

                <button
                    className="admin-menu-item"
                    onClick={() => {
                        document.getElementById("admin-applications")
                            ?.scrollIntoView({ behavior: "smooth" });
                    }}
                >
                    <Users size={19} />
                    Merchant Applications
                </button>

                <button
                    className="admin-menu-item"
                    onClick={() => navigate("/admin/merchants")}
                >
                    <Store size={19} />
                    All Merchants
                </button>

                <div className="admin-sidebar-bottom">
                    <button onClick={handleLogout}>
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>

            </aside>

            <main className="admin-main">

                <header className="admin-topbar">
                    <div>
                        <h1>Platform Dashboard</h1>
                        <p>Manage and monitor your ShopSherpa platform.</p>
                    </div>

                    <div className="admin-profile">
                        <ShieldCheck size={20} />
                        Platform Admin
                    </div>
                </header>

                {error && (
                    <p className="admin-dashboard-error">{error}</p>
                )}

                <section className="admin-stats">

                    <div className="admin-stat-card">
                        <div className="admin-stat-icon blue">
                            <Store size={23} />
                        </div>
                        <p>Total Merchants</p>
                        <h2>{totalMerchants}</h2>
                    </div>

                    <div className="admin-stat-card">
                        <div className="admin-stat-icon orange">
                            <Users size={23} />
                        </div>
                        <p>Pending Applications</p>
                        <h2>{counts.under_review || 0}</h2>
                    </div>

                    <div className="admin-stat-card">
                        <div className="admin-stat-icon green">
                            <CheckCircle size={23} />
                        </div>
                        <p>Active Merchants</p>
                        <h2>{counts.active || 0}</h2>
                    </div>

                </section>

                <section className="admin-applications" id="admin-applications">

                    <div className="admin-section-heading">
                        <div>
                            <h2>Pending Merchant Applications</h2>
                            <p>Review and approve merchant registrations.</p>
                        </div>

                        <div className="admin-application-actions">
                            <span>{merchants.length} Pending</span>

                            <button
                                className="admin-refresh-button"
                                onClick={fetchDashboardData}
                            >
                                <RefreshCw size={15} />
                                Refresh
                            </button>
                        </div>
                    </div>

                    {merchants.length === 0 ? (
                        <div className="admin-empty">
                            <CheckCircle size={30} />
                            <h3>All caught up!</h3>
                            <p>No pending merchant applications.</p>
                        </div>
                    ) : (
                        <div className="admin-table-wrapper">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>Merchant</th>
                                        <th>Organization</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {merchants.map((merchant) => (
                                        <tr key={merchant.id}>
                                            <td>
                                                <strong>
                                                    {merchant.owner_name || merchant.email}
                                                </strong>
                                                <small>{merchant.email}</small>
                                            </td>

                                            <td>
                                                {merchant.legal_name || merchant.trade_name || "—"}
                                            </td>

                                            <td>
                                                <span className="admin-pending-badge">
                                                    Pending
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    className="admin-approve-button"
                                                    onClick={() =>
                                                        approveMerchant(merchant.id)
                                                    }
                                                >
                                                    Approve
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                </section>

            </main>
        </div>
    );
}

export default AdminDashboard;
