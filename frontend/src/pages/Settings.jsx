
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Settings as SettingsIcon,
    Bell,
    ShieldCheck,
    LogOut
} from "lucide-react";

const defaultNotifications = {
    productUpdates: true,
    orderUpdates: true,
    emailNotifications: true
};

function Settings() {
    const navigate = useNavigate();

    const [notifications, setNotifications] = useState(() => {
        try {
            const savedSettings = localStorage.getItem(
                "shopSherpa_notifications"
            );

            return savedSettings
                ? {
                    ...defaultNotifications,
                    ...JSON.parse(savedSettings)
                }
                : defaultNotifications;

        } catch (error) {
            console.error("Settings loading error:", error);
            return defaultNotifications;
        }
    });

    const handleToggle = (key) => {
        setNotifications(prev => {
            const updatedSettings = {
                ...prev,
                [key]: !prev[key]
            };

            localStorage.setItem(
                "shopSherpa_notifications",
                JSON.stringify(updatedSettings)
            );

            return updatedSettings;
        });
    };

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        navigate("/");
    };

    return (
        <div className="settings-page">

            <div className="settings-header">
                <div>
                    <h1>Settings</h1>
                    <p>Manage your merchant account preferences.</p>
                </div>

                <SettingsIcon size={30} />
            </div>

            {/* Notifications */}
            <section className="settings-section">

                <div className="settings-section-title">
                    <Bell size={22} />
                    <h2>Notification Preferences</h2>
                </div>

                <div className="settings-option">
                    <div>
                        <h3>Product Updates</h3>
                        <p>Receive updates related to your products.</p>
                    </div>

                    <input
                        type="checkbox"
                        checked={notifications.productUpdates}
                        onChange={() => handleToggle("productUpdates")}
                    />
                </div>

                <div className="settings-option">
                    <div>
                        <h3>Order Updates</h3>
                        <p>Receive notifications about order activities.</p>
                    </div>

                    <input
                        type="checkbox"
                        checked={notifications.orderUpdates}
                        onChange={() => handleToggle("orderUpdates")}
                    />
                </div>

                <div className="settings-option">
                    <div>
                        <h3>Email Notifications</h3>
                        <p>Receive updates through email.</p>
                    </div>

                    <input
                        type="checkbox"
                        checked={notifications.emailNotifications}
                        onChange={() => handleToggle("emailNotifications")}
                    />
                </div>

            </section>

            {/* Security */}
            <section className="settings-section">

                <div className="settings-section-title">
                    <ShieldCheck size={22} />
                    <h2>Security</h2>
                </div>

                <div className="settings-option">
                    <div>
                        <h3>Account Security</h3>
                        <p>
                            Your merchant account is protected
                            by login authentication.
                        </p>
                    </div>
                </div>

            </section>

            {/* Account */}
            <section className="settings-section">

                <div className="settings-section-title">
                    <LogOut size={22} />
                    <h2>Account</h2>
                </div>

                <div className="settings-option">
                    <div>
                        <h3>Logout</h3>
                        <p>Sign out from your merchant account.</p>
                    </div>

                    <button
                        className="settings-logout-btn"
                        onClick={handleLogout}
                    >
                        <LogOut size={17} />
                        Logout
                    </button>
                </div>

            </section>

        </div>
    );
}

export default Settings;
