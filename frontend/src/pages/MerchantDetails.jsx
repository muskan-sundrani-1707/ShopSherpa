import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Store,
    User,
    MapPin,
    CheckCircle2,
    XCircle,
    Power,
    Package,
    Truck,
    RotateCcw
} from "lucide-react";
import { adminApi } from "../services/api";
import { formatCurrency } from "../utils/cart";
import AdminLayout from "../components/AdminLayout";
import StatusBadge from "../components/StatusBadge";
import FeedbackBanner from "../components/FeedbackBanner";

function MerchantDetails() {
    const { merchantId } = useParams();
    const navigate = useNavigate();

    const [merchant, setMerchant] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [error, setError] = useState("");

    const fetchMerchant = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const response = await adminApi.get(`/admin/merchants/${merchantId}`);
            setMerchant(response.data.merchant);
        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin/login");
                return;
            }
            setError(err.response?.data?.error || "Unable to load merchant details.");
        } finally {
            setLoading(false);
        }
    }, [merchantId, navigate]);

    useEffect(() => {
        let active = true;
        const token = sessionStorage.getItem("admin_access_token");
        if (!token) {
            navigate("/admin/login");
            return;
        }

        adminApi
            .get(`/admin/merchants/${merchantId}`)
            .then((res) => {
                if (active) setMerchant(res.data.merchant);
            })
            .catch((err) => {
                if (!active) return;
                if (err.response?.status === 401 || err.response?.status === 403) {
                    sessionStorage.removeItem("admin_access_token");
                    navigate("/admin/login");
                    return;
                }
                setError(err.response?.data?.error || "Unable to load merchant details.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [merchantId, navigate]);

    const handleDecision = async (action) => {
        if (!merchant) return;
        try {
            setActionLoading(true);
            setFeedback(null);
            setError("");

            const response = await adminApi.post(
                `/admin/merchants/${merchant.id}/${action}`,
                {}
            );

            setFeedback({
                type: action === "approve" ? "success" : "warning",
                message:
                    response.data?.message ||
                    `Merchant ${action === "approve" ? "approved" : "rejected"}.`
            });

            await fetchMerchant();
        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin/login");
                return;
            }
            setError(err.response?.data?.error || `Unable to ${action} merchant.`);
        } finally {
            setActionLoading(false);
        }
    };

    const handleStatusToggle = async () => {
        if (!merchant) return;
        const nextStatus = merchant.status === "active" ? "inactive" : "active";

        try {
            setActionLoading(true);
            setFeedback(null);
            setError("");

            await adminApi.put(`/admin/merchants/${merchant.id}/status`, {
                status: nextStatus
            });

            setFeedback({
                type: "success",
                message: `Merchant marked as ${nextStatus}.`
            });

            await fetchMerchant();
        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin/login");
                return;
            }
            setError(err.response?.data?.error || "Unable to update merchant status.");
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <AdminLayout>
            <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginBottom: 18 }}
                onClick={() => navigate("/admin/merchants")}
            >
                <ArrowLeft size={16} />
                Back to All Merchants
            </button>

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

            {loading ? (
                <div className="details-grid">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="skeleton" style={{ height: 180, borderRadius: 16 }} />
                    ))}
                </div>
            ) : !merchant ? (
                <div className="empty-state-card">
                    <Store size={30} />
                    <h3>Merchant not found</h3>
                </div>
            ) : (
                <>
                    <div className="page-head">
                        <div>
                            <h1>{merchant.trade_name || merchant.legal_name}</h1>
                            <p className="tabular">Merchant ID #{merchant.id}</p>
                        </div>

                        <div className="page-head-actions">
                            <StatusBadge status={merchant.status} />

                            {merchant.status === "under_review" && (
                                <>
                                    <button
                                        type="button"
                                        className="btn btn-success"
                                        disabled={actionLoading}
                                        onClick={() => handleDecision("approve")}
                                    >
                                        <CheckCircle2 size={16} />
                                        {actionLoading ? "Working..." : "Approve Store"}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-danger"
                                        disabled={actionLoading}
                                        onClick={() => handleDecision("reject")}
                                    >
                                        <XCircle size={16} />
                                        Reject
                                    </button>
                                </>
                            )}

                            {(merchant.status === "active" ||
                                merchant.status === "inactive") && (
                                <button
                                    type="button"
                                    className={`btn ${
                                        merchant.status === "active"
                                            ? "btn-danger"
                                            : "btn-success"
                                    }`}
                                    disabled={actionLoading}
                                    onClick={handleStatusToggle}
                                >
                                    <Power size={16} />
                                    {actionLoading
                                        ? "Updating..."
                                        : merchant.status === "active"
                                            ? "Deactivate Store"
                                            : "Activate Store"}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="details-grid">
                        <section className="card card-pad">
                            <div className="card-header">
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <div className="kpi-icon icon-brand"><Store size={19} /></div>
                                    <h2>Business Information</h2>
                                </div>
                            </div>
                            <div className="detail-row">
                                <strong>Legal Name</strong>
                                <span>{merchant.legal_name || "N/A"}</span>
                            </div>
                            <div className="detail-row">
                                <strong>Trade Name</strong>
                                <span>{merchant.trade_name || "N/A"}</span>
                            </div>
                            <div className="detail-row">
                                <strong>Organization</strong>
                                <span>{merchant.organization || "N/A"}</span>
                            </div>
                            <div className="detail-row">
                                <strong>GSTIN</strong>
                                <span>{merchant.gstin || "Not provided"}</span>
                            </div>
                        </section>

                        <section className="card card-pad">
                            <div className="card-header">
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <div className="kpi-icon icon-ai"><User size={19} /></div>
                                    <h2>Owner &amp; Support</h2>
                                </div>
                            </div>
                            <div className="detail-row">
                                <strong>Owner Name</strong>
                                <span>{merchant.owner_name || "N/A"}</span>
                            </div>
                            <div className="detail-row">
                                <strong>Login Email</strong>
                                <span>{merchant.email || "N/A"}</span>
                            </div>
                            <div className="detail-row">
                                <strong>Support Email</strong>
                                <span>{merchant.support_email || "N/A"}</span>
                            </div>
                            <div className="detail-row">
                                <strong>Support Phone</strong>
                                <span>{merchant.support_phone || "N/A"}</span>
                            </div>
                        </section>

                        <section className="card card-pad">
                            <div className="card-header">
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <div className="kpi-icon icon-blue"><MapPin size={19} /></div>
                                    <h2>Business Address</h2>
                                </div>
                            </div>
                            <div className="detail-row">
                                <strong>Address</strong>
                                <span>{merchant.address || "N/A"}</span>
                            </div>
                            <div className="detail-row">
                                <strong>PIN Code</strong>
                                <span className="tabular">{merchant.pin_code || "N/A"}</span>
                            </div>
                        </section>

                        <section className="card card-pad">
                            <div className="card-header">
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <div className="kpi-icon icon-green"><Package size={19} /></div>
                                    <h2>Catalog Summary</h2>
                                </div>
                            </div>
                            <div className="detail-row">
                                <strong>Total Products</strong>
                                <span className="tabular">{merchant.total_products ?? 0}</span>
                            </div>
                            <div className="detail-row">
                                <strong>Active Products</strong>
                                <span className="tabular">{merchant.active_products ?? 0}</span>
                            </div>
                        </section>

                        <section className="card card-pad">
                            <div className="card-header">
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <div className="kpi-icon icon-blue"><Truck size={19} /></div>
                                    <h2>Delivery Rules</h2>
                                </div>
                            </div>
                            {merchant.delivery_rules?.length > 0 ? (
                                merchant.delivery_rules.map((rule, index) => (
                                    <div className="detail-row" key={index}>
                                        <strong className="tabular">PIN {rule.area_pin_code}</strong>
                                        <span className="tabular">
                                            {rule.delivery_days} day(s) •{" "}
                                            {Number(rule.delivery_charge) === 0
                                                ? "Free"
                                                : formatCurrency(rule.delivery_charge)}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
                                    No delivery rules configured.
                                </p>
                            )}
                        </section>

                        <section className="card card-pad">
                            <div className="card-header">
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <div className="kpi-icon icon-amber"><RotateCcw size={19} /></div>
                                    <h2>Return Policy</h2>
                                </div>
                            </div>
                            {merchant.return_rule ? (
                                <>
                                    <div className="detail-row">
                                        <strong>Return Window</strong>
                                        <span className="tabular">
                                            {merchant.return_rule.return_days} day(s)
                                        </span>
                                    </div>
                                    <div className="detail-row">
                                        <strong>Conditions</strong>
                                        <span>{merchant.return_rule.conditions}</span>
                                    </div>
                                </>
                            ) : (
                                <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
                                    No return policy configured.
                                </p>
                            )}
                        </section>
                    </div>
                </>
            )}
        </AdminLayout>
    );
}

export default MerchantDetails;
