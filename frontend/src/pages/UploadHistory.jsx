import { useCallback, useEffect, useState } from "react";
import { RefreshCw, History, FileText } from "lucide-react";
import api from "../services/api";
import MerchantLayout from "../components/MerchantLayout";
import StatusBadge from "../components/StatusBadge";
import FeedbackBanner from "../components/FeedbackBanner";

function UploadHistory() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchHistory = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const response = await api.get("/feeds/history");
            setHistory(response.data.history || []);
        } catch (err) {
            setError(
                err.response?.data?.error ||
                err.response?.data?.message ||
                "Unable to load upload history."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        api.get("/feeds/history")
            .then((res) => {
                if (active) setHistory(res.data.history || []);
            })
            .catch((err) => {
                if (active) {
                    setError(
                        err.response?.data?.error ||
                        err.response?.data?.message ||
                        "Unable to load upload history."
                    );
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    return (
        <MerchantLayout>
            <div className="page-head">
                <div>
                    <h1>Upload History</h1>
                    <p>Audit every bulk CSV import processed for your store.</p>
                </div>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={fetchHistory}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {error && (
                <FeedbackBanner
                    type="error"
                    message={error}
                    onDismiss={() => setError("")}
                />
            )}

            <section className="card card-pad">
                {loading ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="skeleton" style={{ height: 48 }} />
                        ))}
                    </div>
                ) : history.length === 0 ? (
                    <div className="empty-state-card">
                        <div className="empty-state-icon">
                            <History size={28} />
                        </div>
                        <h3>No uploads yet</h3>
                        <p>Your CSV product import history will appear here once you upload a file.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>File Name</th>
                                    <th>Uploaded</th>
                                    <th>Total Rows</th>
                                    <th>Successful</th>
                                    <th>Duplicates</th>
                                    <th>Failed</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((item) => (
                                    <tr key={item.upload_id}>
                                        <td>
                                            <span
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: 8,
                                                    fontWeight: 600,
                                                    color: "var(--text)"
                                                }}
                                            >
                                                <FileText size={16} color="var(--brand)" />
                                                {item.filename}
                                            </span>
                                        </td>
                                        <td>
                                            {item.uploaded_at
                                                ? new Date(item.uploaded_at).toLocaleString()
                                                : "—"}
                                        </td>
                                        <td className="tabular">{item.total_rows}</td>
                                        <td
                                            className="tabular"
                                            style={{ color: "var(--success)", fontWeight: 700 }}
                                        >
                                            {item.successful_products}
                                        </td>
                                        <td className="tabular">{item.duplicate_products}</td>
                                        <td className="tabular">{item.failed_products}</td>
                                        <td>
                                            <StatusBadge status={item.status} />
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

export default UploadHistory;
