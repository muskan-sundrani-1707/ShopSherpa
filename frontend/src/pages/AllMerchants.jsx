
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
    ArrowLeft,
    Store,
    Search,
    RefreshCw,
    Eye,
    Power
} from "lucide-react";

function AllMerchants() {
    const navigate = useNavigate();

    const [merchants, setMerchants] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchMerchants = async () => {
        try {
            setLoading(true);
            setError("");

            const token = sessionStorage.getItem("admin_access_token");

            if (!token) {
                navigate("/admin/login");
                return;
            }

            const response = await axios.get(
                "http://127.0.0.1:5000/api/admin/merchants",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setMerchants(response.data.merchants || []);

        } catch (err) {
            if (
                err.response?.status === 401 ||
                err.response?.status === 403
            ) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin/login");
                return;
            }

            setError(
                err.response?.data?.error ||
                "Unable to load merchants."
            );
        } finally {
            setLoading(false);
        }
    };

    // ACTIVATE / DEACTIVATE MERCHANT

    const toggleMerchantStatus = async (merchant) => {
        const newStatus =
            merchant.status === "active" ? "inactive" : "active";

        const confirmed = window.confirm(
            `Are you sure you want to ${newStatus === "active" ? "activate" : "deactivate"} this merchant?`
        );

        if (!confirmed) return;

        try {
            const token = sessionStorage.getItem("admin_access_token");

            await axios.put(
                `http://127.0.0.1:5000/api/admin/merchants/${merchant.id}/status`,
                {
                    status: newStatus
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setMerchants((prev) =>
                prev.map((item) =>
                    item.id === merchant.id
                        ? { ...item, status: newStatus }
                        : item
                )
            );

        } catch (err) {
            alert(
                err.response?.data?.error ||
                "Unable to update merchant status."
            );
        }
    };

    useEffect(() => {
        fetchMerchants();
    }, []);

    const filteredMerchants = merchants.filter((merchant) => {
        const searchText = search.toLowerCase();

        const matchesSearch =
            (merchant.owner_name || "").toLowerCase().includes(searchText) ||
            (merchant.email || "").toLowerCase().includes(searchText) ||
            (merchant.legal_name || "").toLowerCase().includes(searchText) ||
            (merchant.trade_name || "").toLowerCase().includes(searchText);

        const matchesStatus =
            statusFilter === "all" ||
            merchant.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const getStatusClass = (status) => {
        if (status === "active") return "merchant-status-active";
        if (status === "under_review") return "merchant-status-pending";
        return "merchant-status-other";
    };

    return (
        <div className="all-merchants-page">

            <header className="all-merchants-header">

                <button
                    className="merchant-back-button"
                    onClick={() => navigate("/admin/dashboard")}
                >
                    <ArrowLeft size={18} />
                    Back to Dashboard
                </button>

                <button
                    className="merchant-refresh-button"
                    onClick={fetchMerchants}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>

            </header>

            <main className="all-merchants-content">

                <div className="all-merchants-title">
                    <div className="all-merchants-icon">
                        <Store size={25} />
                    </div>

                    <div>
                        <h1>All Merchants</h1>
                        <p>View and manage registered merchants.</p>
                    </div>
                </div>

                <div className="merchant-summary">
                    <div>
                        <p>Total Merchants</p>
                        <h2>{merchants.length}</h2>
                    </div>
                </div>

                <div className="merchant-filters">

                    <div className="merchant-search">
                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search merchant, email or business..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">All Statuses</option>
                        <option value="registered">Registered</option>
                        <option value="details_complete">Details Complete</option>
                        <option value="under_review">Under Review</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>

                </div>

                {error && (
                    <p className="admin-dashboard-error">{error}</p>
                )}

                {loading ? (
                    <div className="admin-loading">
                        Loading merchants...
                    </div>
                ) : filteredMerchants.length === 0 ? (
                    <div className="admin-empty">
                        <Store size={30} />
                        <h3>No merchants found</h3>
                        <p>Try changing your search or status filter.</p>
                    </div>
                ) : (
                    <div className="all-merchants-table-wrapper">

                        <table className="all-merchants-table">

                            <thead>
                                <tr>
                                    <th>Merchant</th>
                                    <th>Business Name</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredMerchants.map((merchant) => (
                                    <tr key={merchant.id}>

                                        <td>
                                            <strong>
                                                {merchant.owner_name || "—"}
                                            </strong>
                                            <small>
                                                ID: {merchant.id}
                                            </small>
                                        </td>

                                        <td>
                                            {merchant.legal_name ||
                                                merchant.trade_name || "—"}
                                        </td>

                                        <td>{merchant.email || "—"}</td>

                                        <td>
                                            {merchant.support_phone || "—"}
                                        </td>

                                        <td>
                                            <span className={getStatusClass(merchant.status)}>
                                                {(merchant.status || "unknown").replaceAll("_", " ")}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="merchant-action-buttons">

                                                <button
                                                    className="merchant-view-button"
                                                    onClick={() =>
                                                        navigate(`/admin/merchants/${merchant.id}`)
                                                    }
                                                >
                                                    <Eye size={16} />
                                                    View Details
                                                </button>

                                                {(merchant.status === "active" ||
                                                    merchant.status === "inactive") && (
                                                    <button
                                                        className="merchant-toggle-button"
                                                        onClick={() =>
                                                            toggleMerchantStatus(merchant)
                                                        }
                                                    >
                                                        <Power size={15} />
                                                        {merchant.status === "active"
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

            </main>
        </div>
    );
}

export default AllMerchants;
