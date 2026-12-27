
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
    ArrowLeft,
    Store,
    User,
    Mail,
    Phone,
    MapPin
} from "lucide-react";

function MerchantDetails() {
    const { merchantId } = useParams();
    const navigate = useNavigate();

    const [merchant, setMerchant] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchMerchant = async () => {
            try {
                const token = sessionStorage.getItem("admin_access_token");

                if (!token) {
                    navigate("/admin/login");
                    return;
                }

                const response = await axios.get(
                    `http://127.0.0.1:5000/api/admin/merchants/${merchantId}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                setMerchant(response.data.merchant);

            } catch (err) {
                setError(
                    err.response?.data?.error ||
                    "Unable to load merchant details."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchMerchant();
    }, [merchantId, navigate]);

    if (loading) {
        return <div className="admin-page">Loading merchant details...</div>;
    }

    if (error) {
        return (
            <div className="admin-page">
                <button
                    className="admin-back-btn"
                    onClick={() => navigate("/admin/merchants")}
                >
                    <ArrowLeft size={18} /> Back
                </button>
                <p>{error}</p>
            </div>
        );
    }

    if (!merchant) {
        return <div className="admin-page">Merchant not found.</div>;
    }

    return (
        <div className="admin-page">

            <button
                className="admin-back-btn"
                onClick={() => navigate("/admin/merchants")}
            >
                <ArrowLeft size={18} />
                Back to All Merchants
            </button>

            <div className="admin-details-header">
                <div>
                    <h1>{merchant.trade_name || merchant.legal_name}</h1>
                    <p>Merchant ID: #{merchant.id}</p>
                </div>

                <span className={`merchant-status ${merchant.status}`}>
                    {merchant.status}
                </span>
            </div>

            <div className="admin-details-grid">

                <section className="admin-details-card">
                    <h2><Store size={19} /> Business Information</h2>

                    <p><strong>Legal Name:</strong> {merchant.legal_name || "N/A"}</p>
                    <p><strong>Trade Name:</strong> {merchant.trade_name || "N/A"}</p>
                    <p><strong>Organization:</strong> {merchant.organization || "N/A"}</p>
                    <p><strong>GSTIN:</strong> {merchant.gstin || "N/A"}</p>
                </section>

                <section className="admin-details-card">
                    <h2><User size={19} /> Owner Information</h2>

                    <p><strong>Owner:</strong> {merchant.owner_name || "N/A"}</p>
                    <p><Mail size={16} /> {merchant.email || "N/A"}</p>
                    <p><strong>Support Email:</strong> {merchant.support_email || "N/A"}</p>
                    <p><Phone size={16} /> {merchant.support_phone || "N/A"}</p>
                </section>

                <section className="admin-details-card">
                    <h2><MapPin size={19} /> Address</h2>

                    <p>{merchant.address || "N/A"}</p>
                    <p><strong>PIN Code:</strong> {merchant.pin_code || "N/A"}</p>
                </section>

                <section className="admin-details-card">
                    <h2>Delivery Rules</h2>

                    {merchant.delivery_rules?.length > 0 ? (
                        merchant.delivery_rules.map((rule, index) => (
                            <p key={index}>
                                <strong>PIN:</strong> {rule.area_pin_code}
                                {" | "}
                                <strong>Days:</strong> {rule.delivery_days}
                                {" | "}
                                <strong>Charge:</strong> ₹{rule.delivery_charge}
                            </p>
                        ))
                    ) : (
                        <p>No delivery rules added.</p>
                    )}
                </section>

                <section className="admin-details-card">
                    <h2>Return Policy</h2>

                    {merchant.return_rule ? (
                        <>
                            <p>
                                <strong>Return Days:</strong>{" "}
                                {merchant.return_rule.return_days}
                            </p>
                            <p>
                                <strong>Conditions:</strong>{" "}
                                {merchant.return_rule.conditions}
                            </p>
                        </>
                    ) : (
                        <p>No return policy added.</p>
                    )}
                </section>

            </div>
        </div>
    );
}

export default MerchantDetails;
