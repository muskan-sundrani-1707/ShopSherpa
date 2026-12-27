import { useEffect, useState } from "react";
import { RefreshCw, History, FileText } from "lucide-react";
import api from "../services/api";

function UploadHistory() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchHistory = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/feeds/history");
            setHistory(response.data.history || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load upload history."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    return (
        <div className="upload-page">
            <div className="upload-header">
                <div>
                    <h1>Upload History</h1>
                    <p>View all your previous CSV product uploads.</p>
                </div>

                <History size={32} />
            </div>

            <div className="upload-history">
                <div className="history-header">
                    <h2>Previous Uploads</h2>

                    <button onClick={fetchHistory}>
                        <RefreshCw size={15} />
                        Refresh
                    </button>
                </div>

                {loading ? (
                    <p>Loading upload history...</p>
                ) : error ? (
                    <p>{error}</p>
                ) : history.length === 0 ? (
                    <p>No upload history found.</p>
                ) : (
                    <div className="history-table-container">
                        <table className="history-table">
                            <thead>
                                <tr>
                                    <th>File Name</th>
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
                                            <FileText
                                                size={15}
                                                style={{
                                                    marginRight: "7px",
                                                    verticalAlign: "middle"
                                                }}
                                            />
                                            {item.filename}
                                        </td>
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

export default UploadHistory;