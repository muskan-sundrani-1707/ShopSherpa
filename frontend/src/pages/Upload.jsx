
import { useEffect, useState } from "react";
import { Upload as UploadIcon, FileText, RefreshCw } from "lucide-react";
import api from "../services/api";

function Upload() {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState("");
    const [result, setResult] = useState(null);
    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(true);

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const response = await api.get("/feeds/history");
            setHistory(response.data.history || []);
        } catch (error) {
            console.error("History error:", error);
        } finally {
            setLoadingHistory(false);
        }
    };

    const handleUpload = async (e) => {
        e.preventDefault();

        if (!file) {
            setMessage("Please select a CSV file.");
            return;
        }

        if (!file.name.toLowerCase().endsWith(".csv")) {
            setMessage("Only CSV files are allowed.");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        setUploading(true);
        setMessage("");
        setResult(null);

        try {
            const response = await api.post(
                "/feeds/upload",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data"
                    }
                }
            );

            setResult(response.data);
            setMessage("CSV uploaded successfully!");
            setFile(null);

            e.target.reset();

            await fetchHistory();

        } catch (error) {
            console.error(
                "Upload error:",
                error.response?.data || error.message
            );

            setMessage(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "CSV upload failed."
            );
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="upload-page">

            <div className="upload-header">
                <div>
                    <h1>CSV Upload</h1>
                    <p>Upload multiple products to your catalogue.</p>
                </div>

                <UploadIcon size={30} />
            </div>

            {/* Upload Form */}
            <div className="upload-card">

                <div className="upload-icon">
                    <FileText size={35} />
                </div>

                <h2>Upload Product CSV</h2>

                <p>
                    Select a CSV file containing your product details.
                </p>

                <form onSubmit={handleUpload}>

                    <input
                        type="file"
                        accept=".csv"
                        onChange={(e) => {
                            setFile(e.target.files[0] || null);
                            setMessage("");
                            setResult(null);
                        }}
                    />

                    {file && (
                        <p className="selected-file">
                            Selected: {file.name}
                        </p>
                    )}

                    <button type="submit" disabled={uploading}>
                        <UploadIcon size={18} />
                        {uploading ? "Uploading..." : "Upload CSV"}
                    </button>

                </form>

                {message && (
                    <p className="upload-message">{message}</p>
                )}

            </div>

            {/* Upload Result */}
            {result && (
                <div className="upload-result">

                    <h2>Upload Results</h2>

                    <div className="upload-stats">

                        <div>
                            <h3>{result.total_rows ?? 0}</h3>
                            <p>Total Rows</p>
                        </div>

                        <div>
                            <h3>{result.successful_products ?? 0}</h3>
                            <p>Successful</p>
                        </div>

                        <div>
                            <h3>{result.duplicate_products ?? 0}</h3>
                            <p>Duplicates</p>
                        </div>

                        <div>
                            <h3>{result.failed_products ?? 0}</h3>
                            <p>Failed</p>
                        </div>

                    </div>

                </div>
            )}

            {/* Upload History */}
            <div className="upload-history">

                <div className="history-header">
                    <h2>Upload History</h2>

                    <button onClick={fetchHistory}>
                        <RefreshCw size={16} />
                        Refresh
                    </button>
                </div>

                {loadingHistory ? (
                    <p>Loading history...</p>
                ) : history.length === 0 ? (
                    <p>No upload history available.</p>
                ) : (

                    <div className="history-table-container">

                        <table className="history-table">

                            <thead>
                                <tr>
                                    <th>Filename</th>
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
                                        <td>{item.filename}</td>
                                        <td>{item.total_rows}</td>
                                        <td>{item.successful_products}</td>
                                        <td>{item.duplicate_products}</td>
                                        <td>{item.failed_products}</td>
                                        <td>{item.status}</td>
                                    </tr>
                                ))}
                            </tbody>

                        </table>

                    </div>
                )}

            </div>

        </div>
    );
}

export default Upload;
