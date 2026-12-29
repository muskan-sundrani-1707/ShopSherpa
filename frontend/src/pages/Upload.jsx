import { useCallback, useEffect, useState } from "react";
import { Upload as UploadIcon, FileText, RefreshCw, AlertCircle, CheckCircle2, Copy } from "lucide-react";
import api from "../services/api";
import MerchantLayout from "../components/MerchantLayout";
import StatusBadge from "../components/StatusBadge";
import FeedbackBanner from "../components/FeedbackBanner";

function Upload() {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [result, setResult] = useState(null);
    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(true);

    const fetchHistory = useCallback(async () => {
        try {
            setLoadingHistory(true);
            const response = await api.get("/feeds/history");
            setHistory(response.data.history || []);
        } catch (error) {
            console.error("History error:", error);
        } finally {
            setLoadingHistory(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        api.get("/feeds/history")
            .then((res) => {
                if (active) setHistory(res.data.history || []);
            })
            .catch((err) => console.error("History error:", err))
            .finally(() => {
                if (active) setLoadingHistory(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handleUpload = async (e) => {
        e.preventDefault();

        if (!file) {
            setFeedback({ type: "warning", message: "Please select a CSV file first." });
            return;
        }

        if (!file.name.toLowerCase().endsWith(".csv")) {
            setFeedback({ type: "error", message: "Only .csv files are allowed." });
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        setUploading(true);
        setFeedback(null);
        setResult(null);

        try {
            const response = await api.post("/feeds/upload", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });

            setResult(response.data);
            setFeedback({
                type: "success",
                message: `Processed ${response.data.total_rows ?? 0} row(s): ${response.data.successful_products ?? 0} added.`
            });
            setFile(null);
            e.target.reset();
            await fetchHistory();
        } catch (error) {
            setFeedback({
                type: "error",
                message:
                    error.response?.data?.error ||
                    error.response?.data?.message ||
                    "CSV upload failed."
            });
        } finally {
            setUploading(false);
        }
    };

    return (
        <MerchantLayout>
            <div className="page-head">
                <div>
                    <h1>CSV Bulk Upload</h1>
                    <p>Import multiple products at once with automatic duplicate and schema validation.</p>
                </div>
            </div>

            {feedback && (
                <FeedbackBanner
                    type={feedback.type}
                    message={feedback.message}
                    onDismiss={() => setFeedback(null)}
                />
            )}

            <section className="card card-pad" style={{ marginBottom: 24 }}>
                <div className="card-header">
                    <div>
                        <h2>Upload Product Catalog CSV</h2>
                        <p>
                            Required columns: <code>name</code>, <code>category</code>,{" "}
                            <code>price</code>, <code>stock_quantity</code>. Optional:{" "}
                            <code>description</code>, <code>image_url</code>. Max 5 MB (UTF-8).
                        </p>
                    </div>
                </div>

                <form onSubmit={handleUpload}>
                    <div className="upload-dropzone">
                        <div className="kpi-icon icon-ai" style={{ width: 54, height: 54 }}>
                            <FileText size={26} />
                        </div>
                        <div>
                            <strong style={{ display: "block", fontSize: 16 }}>
                                {file ? file.name : "Choose a CSV file to upload"}
                            </strong>
                            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                                Duplicates are skipped safely without breaking valid rows.
                            </span>
                        </div>
                        <input
                            type="file"
                            accept=".csv"
                            onChange={(e) => {
                                setFile(e.target.files[0] || null);
                                setFeedback(null);
                                setResult(null);
                            }}
                        />
                        <button
                            type="submit"
                            className="btn btn-primary btn-lg"
                            disabled={uploading}
                        >
                            <UploadIcon size={17} />
                            {uploading ? "Uploading & Validating..." : "Upload CSV"}
                        </button>
                    </div>
                </form>
            </section>

            {/* UPLOAD RESULT */}
            {result && (
                <section className="card card-pad" style={{ marginBottom: 24 }}>
                    <div className="card-header">
                        <h2>Upload Results</h2>
                    </div>

                    <div className="kpi-grid">
                        <div className="kpi-card">
                            <span className="kpi-label">Total Rows</span>
                            <div className="kpi-value tabular">{result.total_rows ?? 0}</div>
                        </div>
                        <div className="kpi-card">
                            <div className="kpi-top">
                                <span className="kpi-label">Successful</span>
                                <CheckCircle2 size={18} color="var(--success)" />
                            </div>
                            <div className="kpi-value tabular" style={{ color: "var(--success)" }}>
                                {result.successful_products ?? 0}
                            </div>
                        </div>
                        <div className="kpi-card">
                            <div className="kpi-top">
                                <span className="kpi-label">Duplicates</span>
                                <Copy size={18} color="var(--warning)" />
                            </div>
                            <div className="kpi-value tabular" style={{ color: "var(--warning)" }}>
                                {result.duplicate_products ?? 0}
                            </div>
                        </div>
                        <div className="kpi-card">
                            <div className="kpi-top">
                                <span className="kpi-label">Failed</span>
                                <AlertCircle size={18} color="var(--danger)" />
                            </div>
                            <div className="kpi-value tabular" style={{ color: "var(--danger)" }}>
                                {result.failed_products ?? 0}
                            </div>
                        </div>
                    </div>

                    {result.duplicate_rows?.length > 0 && (
                        <div style={{ marginTop: 14 }}>
                            <h3 style={{ fontSize: 15, marginBottom: 8 }}>Duplicate Rows Skipped</h3>
                            <div className="table-wrap">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Row</th>
                                            <th>Product Name</th>
                                            <th>Reason</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {result.duplicate_rows.map((row, idx) => (
                                            <tr key={idx}>
                                                <td className="tabular">Row {row.row}</td>
                                                <td>{row.name}</td>
                                                <td>{row.message}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {result.failed_rows?.length > 0 && (
                        <div style={{ marginTop: 18 }}>
                            <h3 style={{ fontSize: 15, marginBottom: 8, color: "var(--danger)" }}>
                                Failed Rows
                            </h3>
                            <div className="table-wrap">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Row</th>
                                            <th>Error</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {result.failed_rows.map((row, idx) => (
                                            <tr key={idx}>
                                                <td className="tabular">Row {row.row}</td>
                                                <td>{row.error}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </section>
            )}

            {/* RECENT HISTORY */}
            <section className="card card-pad">
                <div className="card-header">
                    <h2>Recent Upload History</h2>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={fetchHistory}>
                        <RefreshCw size={15} />
                        Refresh
                    </button>
                </div>

                {loadingHistory ? (
                    <div className="skeleton" style={{ height: 64 }} />
                ) : history.length === 0 ? (
                    <div className="empty-state-card" style={{ padding: "28px 16px" }}>
                        <p>No upload history available yet.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Filename</th>
                                    <th>Total</th>
                                    <th>Added</th>
                                    <th>Duplicates</th>
                                    <th>Failed</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((item) => (
                                    <tr key={item.upload_id}>
                                        <td>
                                            <span className="cell-primary">{item.filename}</span>
                                            <span className="cell-sub">
                                                {item.uploaded_at
                                                    ? new Date(item.uploaded_at).toLocaleString()
                                                    : "—"}
                                            </span>
                                        </td>
                                        <td className="tabular">{item.total_rows}</td>
                                        <td className="tabular" style={{ color: "var(--success)", fontWeight: 700 }}>
                                            {item.successful_products}
                                        </td>
                                        <td className="tabular">{item.duplicate_products}</td>
                                        <td className="tabular">{item.failed_products}</td>
                                        <td><StatusBadge status={item.status} /></td>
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

export default Upload;
