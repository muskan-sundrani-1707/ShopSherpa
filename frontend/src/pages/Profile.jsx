import { useEffect, useState } from "react";
import { Save, Send, User } from "lucide-react";
import api from "../services/api";
import MerchantLayout from "../components/MerchantLayout";
import StatusBadge from "../components/StatusBadge";
import FeedbackBanner from "../components/FeedbackBanner";

const PROFILE_FIELDS = [
    { name: "owner_name", label: "Owner Name", type: "text" },
    { name: "email", label: "Login Email", type: "email" },
    { name: "legal_name", label: "Legal Business Name", type: "text" },
    { name: "trade_name", label: "Trade / Store Name", type: "text" },
    { name: "gstin", label: "GSTIN (Optional)", type: "text", optional: true },
    { name: "address", label: "Business Address", type: "text" },
    { name: "pin_code", label: "PIN Code", type: "text" },
    { name: "support_email", label: "Support Email", type: "email" },
    { name: "support_phone", label: "Support Phone", type: "tel" }
];

function Profile() {
    const [profile, setProfile] = useState({
        owner_name: "",
        email: "",
        legal_name: "",
        trade_name: "",
        gstin: "",
        address: "",
        pin_code: "",
        support_email: "",
        support_phone: "",
        status: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [submittingReview, setSubmittingReview] = useState(false);
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        let active = true;
        api.get("/merchants/profile")
            .then((response) => {
                if (!active) return;
                setProfile(response.data.profile || response.data);
            })
            .catch((error) => {
                if (!active) return;
                setFeedback({
                    type: "error",
                    message:
                        error.response?.data?.error ||
                        error.response?.data?.message ||
                        "Failed to load profile."
                });
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setProfile((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFeedback(null);

        try {
            const { status: _status, ...updatedProfile } = profile;
            const response = await api.put("/merchants/profile", updatedProfile);
            setProfile(response.data.profile);
            setFeedback({
                type: "success",
                message: "Store profile updated successfully!"
            });
        } catch (error) {
            setFeedback({
                type: "error",
                message:
                    error.response?.data?.error ||
                    error.response?.data?.message ||
                    "Failed to update profile."
            });
        } finally {
            setSaving(false);
        }
    };

    const handleSubmitForReview = async () => {
        setSubmittingReview(true);
        setFeedback(null);

        try {
            const response = await api.post("/merchants/submit-review", {});
            setProfile((prev) => ({ ...prev, status: response.data.status }));
            setFeedback({
                type: "success",
                message: "Store submitted for admin review!"
            });
        } catch (error) {
            setFeedback({
                type: "error",
                message:
                    error.response?.data?.error ||
                    "Unable to submit store for review."
            });
        } finally {
            setSubmittingReview(false);
        }
    };

    const canSubmitReview = profile.status === "details_complete";

    return (
        <MerchantLayout>
            <div className="page-head">
                <div>
                    <h1>Store Profile</h1>
                    <p>Manage your business details and submit your store for verification.</p>
                </div>
                <div className="page-head-actions">
                    {profile.status && <StatusBadge status={profile.status} />}
                    {canSubmitReview && (
                        <button
                            type="button"
                            className="btn btn-ai"
                            disabled={submittingReview}
                            onClick={handleSubmitForReview}
                        >
                            <Send size={16} />
                            {submittingReview ? "Submitting..." : "Submit for Review"}
                        </button>
                    )}
                </div>
            </div>

            {feedback && (
                <FeedbackBanner
                    type={feedback.type}
                    message={feedback.message}
                    onDismiss={() => setFeedback(null)}
                />
            )}

            {profile.status === "rejected" && (
                <FeedbackBanner
                    type="warning"
                    message="Your previous application was rejected. Update your details and save to unlock resubmission."
                />
            )}

            <section className="card card-pad">
                <div className="card-header">
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="kpi-icon icon-brand">
                            <User size={20} />
                        </div>
                        <div>
                            <h2>Business Information</h2>
                            <p>Shown to customers on your product details pages once approved.</p>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="form-grid-2">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="skeleton" style={{ height: 48 }} />
                        ))}
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <div className="form-grid-2">
                            {PROFILE_FIELDS.map((field) => (
                                <div className="form-group" key={field.name}>
                                    <label className="form-label" htmlFor={field.name}>
                                        {field.label}
                                    </label>
                                    <input
                                        id={field.name}
                                        name={field.name}
                                        type={field.type}
                                        className="form-input"
                                        value={profile[field.name] || ""}
                                        onChange={handleChange}
                                        required={!field.optional}
                                    />
                                </div>
                            ))}
                        </div>

                        <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
                            <button type="submit" className="btn btn-primary" disabled={saving}>
                                <Save size={16} />
                                {saving ? "Saving..." : "Save Changes"}
                            </button>

                            {canSubmitReview && (
                                <button
                                    type="button"
                                    className="btn btn-ai"
                                    disabled={submittingReview}
                                    onClick={handleSubmitForReview}
                                >
                                    <Send size={16} />
                                    {submittingReview ? "Submitting..." : "Submit for Admin Review"}
                                </button>
                            )}
                        </div>
                    </form>
                )}
            </section>
        </MerchantLayout>
    );
}

export default Profile;
