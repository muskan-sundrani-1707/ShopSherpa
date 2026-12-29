import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Store,
    Search,
    RefreshCw,
    Eye,
    Power,
    CheckCircle2,
    XCircle
} from "lucide-react";
import { adminApi } from "../services/api";
import AdminLayout from "../components/AdminLayout";
import StatusBadge from "../components/StatusBadge";
import FeedbackBanner from "../components/FeedbackBanner";

function AllMerchants() {
    const navigate = useNavigate();

    const [merchants, setMerchants] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [actionId, setActionId] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [error, setError] = useState("");

    const fetchMerchants = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const response = await adminApi.get("/admin/merchants");
            setMerchants(response.data.merchants || []);
        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin/login");
                return;
            }
            setError(err.response?.data?.error || "Unable to load merchants.");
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

        adminApi
            .get("/admin/merchants")
            .then((res) => {
                if (active) setMerchants(res.data.merchants || []);
            })
            .catch((err) => {
                if (!active) return;
                if (err.response?.status === 401 || err.response?.status === 403) {
                    sessionStorage.removeItem("admin_access_token");
                    navigate("/admin/login");
                    return;
                }
                setError(err.response?.data?.error || "Unable to load merchants.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [navigate]);

    const toggleMerchantStatus = async (merchant) => {
        const newStatus = merchant.status === "active" ? "inactive" : "active";

        try {
            setActionId(merchant.id);
            setFeedback(null);
            setError("");

            await adminApi.put(`/admin/merchants/${merchant.id}/status`, {
                status: newStatus
            });

            setMerchants((prev) =>
                prev.map((item) =>
                    item.id === merchant.id ? { ...item, status: newStatus } : item
                )
            );

            setFeedback({
                type: "success",
                message: `${merchant.trade_name || "Merchant"} marked as ${newStatus}.`
            });
        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin/login");
                return;
            }
            setError(err.response?.data?.error || "Unable to update merchant status.");
        } finally {
            setActionId(null);
        }
    };

    const handleMerchantDecision = async (merchant, action) => {
        try {
            setActionId(merchant.id);
            setFeedback(null);
            setError("");

            const response = await adminApi.post(
                `/admin/merchants/${merchant.id}/${action}`,
                {}
            );

            const nextStatus = action === "approve" ? "active" : "rejected";
            setMerchants((prev) =>
                prev.map((item) =>
                    item.id === merchant.id ? { ...item, status: nextStatus } : item
                )
            );

            setFeedback({
                type: action === "approve" ? "success" : "warning",
                message:
                    response.data?.message ||
                    `Merchant ${action === "approve" ? "approved" : "rejected"}.`
            });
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

    const filteredMerchants = merchants.filter((merchant) => {
        const searchText = search.toLowerCase();
        const matchesSearch =
            (merchant.owner_name || "").toLowerCase().includes(searchText) ||
            (merchant.email || "").toLowerCase().includes(searchText) ||
            (merchant.legal_name || "").toLowerCase().includes(searchText) ||
            (merchant.trade_name || "").toLowerCase().includes(searchText);
        const matchesStatus =
            statusFilter === "all" || merchant.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    return (
        <AdminLayout>
            <div className="page-head">
                <div>
                    <h1>All Merchants</h1>
                    <p>Search, inspect, approve, reject, or toggle merchant store status.</p>
                </div>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={fetchMerchants}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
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

            <section className="card card-pad">
                <div className="filter-bar">
                    <div className="input-icon-wrap">
                        <Search size={17} />
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Search by owner, email, legal or trade name..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        className="form-select"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">All Statuses ({merchants.length})</option>
                        <option value="registered">Registered</option>
                        <option value="details_complete">Details Complete</option>
                        <option value="under_review">Under Review</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="rejected">Rejected</option>
                    </select>
                </div>

                {loading ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="skeleton" style={{ height: 52 }} />
                        ))}
                    </div>
                ) : filteredMerchants.length === 0 ? (
                    <div className="empty-state-card">
                        <div className="empty-state-icon"><Store size={28} /></div>
                        <h3>No merchants found</h3>
                        <p>Try adjusting your search text or status filter.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Merchant</th>
                                    <th>Business Name</th>
                                    <th>Email &amp; Phone</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredMerchants.map((merchant) => (
                                    <tr key={merchant.id}>
                                        <td>
                                            <span className="cell-primary">
                                                {merchant.owner_name || "—"}
                                            </span>
                                            <span className="cell-sub tabular">ID #{merchant.id}</span>
                                        </td>
                                        <td>
                                            <span className="cell-primary">
                                                {merchant.trade_name || merchant.legal_name || "—"}
                                            </span>
                                            <span className="cell-sub">{merchant.legal_name}</span>
                                        </td>
                                        <td>
                                            <span className="cell-primary">{merchant.email || "—"}</span>
                                            <span className="cell-sub">
                                                {merchant.support_phone || "—"}
                                            </span>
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

                                                {merchant.status === "under_review" && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            className="btn btn-success btn-sm"
                                                            disabled={actionId === merchant.id}
                                                            onClick={() =>
                                                                handleMerchantDecision(merchant, "approve")
                                                            }
                                                        >
                                                            <CheckCircle2 size={14} />
                                                            Approve
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn btn-danger btn-sm"
                                                            disabled={actionId === merchant.id}
                                                            onClick={() =>
                                                                handleMerchantDecision(merchant, "reject")
                                                            }
                                                        >
                                                            <XCircle size={14} />
                                                            Reject
                                                        </button>
                                                    </>
                                                )}

                                                {(merchant.status === "active" ||
                                                    merchant.status === "inactive") && (
                                                    <button
                                                        type="button"
                                                        className={`btn btn-sm ${
                                                            merchant.status === "active"
                                                                ? "btn-danger"
                                                                : "btn-success"
                                                        }`}
                                                        disabled={actionId === merchant.id}
                                                        onClick={() => toggleMerchantStatus(merchant)}
                                                    >
                                                        <Power size={14} />
                                                        {actionId === merchant.id
                                                            ? "Updating..."
                                                            : merchant.status === "active"
                                                                ? "Deactivate"
                                                                : "Activate"}
                                                    </button>
                                                )}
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

export default AllMerchants;
