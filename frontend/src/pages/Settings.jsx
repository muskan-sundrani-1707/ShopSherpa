import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, ShieldCheck, LogOut } from "lucide-react";
import MerchantLayout from "../components/MerchantLayout";
import FeedbackBanner from "../components/FeedbackBanner";

const DEFAULT_NOTIFICATIONS = {
    productUpdates: true,
    orderUpdates: true,
    emailNotifications: true
};

function Settings() {
    const navigate = useNavigate();
    const [savedMsg, setSavedMsg] = useState("");

    const [notifications, setNotifications] = useState(() => {
        try {
            const saved = localStorage.getItem("shopSherpa_notifications");
            return saved
                ? { ...DEFAULT_NOTIFICATIONS, ...JSON.parse(saved) }
                : DEFAULT_NOTIFICATIONS;
        } catch {
            return DEFAULT_NOTIFICATIONS;
        }
    });

    const handleToggle = (key) => {
        setNotifications((prev) => {
            const updated = { ...prev, [key]: !prev[key] };
            localStorage.setItem(
                "shopSherpa_notifications",
                JSON.stringify(updated)
            );
            return updated;
        });
        setSavedMsg("Notification preferences saved.");
    };

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        navigate("/");
    };

    return (
        <MerchantLayout>
            <div className="page-head">
                <div>
                    <h1>Settings</h1>
                    <p>Manage preferences and security for your merchant account.</p>
                </div>
            </div>

            {savedMsg && (
                <FeedbackBanner
                    type="success"
                    message={savedMsg}
                    onDismiss={() => setSavedMsg("")}
                />
            )}

            <section className="card card-pad" style={{ marginBottom: 20 }}>
                <div className="card-header">
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="kpi-icon icon-brand"><Bell size={19} /></div>
                        <div>
                            <h2>Notification Preferences</h2>
                            <p>Stored locally for your browser session.</p>
                        </div>
                    </div>
                </div>

                {[
                    {
                        key: "productUpdates",
                        title: "Product Updates",
                        desc: "Receive updates related to catalog validations and imports."
                    },
                    {
                        key: "orderUpdates",
                        title: "Order Updates",
                        desc: "Get notified when customers place or update orders."
                    },
                    {
                        key: "emailNotifications",
                        title: "Email Notifications",
                        desc: "Receive important store approval emails."
                    }
                ].map((opt) => (
                    <div className="settings-row" key={opt.key}>
                        <div>
                            <h3>{opt.title}</h3>
                            <p>{opt.desc}</p>
                        </div>
                        <label className="toggle-switch">
                            <input
                                type="checkbox"
                                checked={Boolean(notifications[opt.key])}
                                onChange={() => handleToggle(opt.key)}
                            />
                            <span className="toggle-slider" />
                        </label>
                    </div>
                ))}
            </section>

            <section className="card card-pad" style={{ marginBottom: 20 }}>
                <div className="card-header">
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="kpi-icon icon-green"><ShieldCheck size={19} /></div>
                        <div>
                            <h2>Account Security</h2>
                            <p>Your merchant session is secured with JWT authentication and bcrypt hashing.</p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="card card-pad">
                <div className="settings-row" style={{ borderBottom: "none", padding: 0 }}>
                    <div>
                        <h3>Sign Out</h3>
                        <p>Clear your active merchant session token from this device.</p>
                    </div>
                    <button
                        type="button"
                        className="btn btn-danger"
                        onClick={handleLogout}
                    >
                        <LogOut size={16} />
                        Logout
                    </button>
                </div>
            </section>
        </MerchantLayout>
    );
}

export default Settings;
