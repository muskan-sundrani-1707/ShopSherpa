import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Lock, Mail, ArrowRight, Store, ShoppingBag } from "lucide-react";
import { adminApi } from "../services/api";
import FeedbackBanner from "../components/FeedbackBanner";

function AdminLogin() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await adminApi.post("/admin/login", {
                email,
                password
            });

            sessionStorage.setItem(
                "admin_access_token",
                response.data.access_token
            );

            navigate("/admin/dashboard");
        } catch (err) {
            setError(
                err.response?.data?.error ||
                "Unable to login. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-icon auth-icon-admin">
                    <ShieldCheck size={28} />
                </div>

                <h1>Admin Console</h1>
                <p className="auth-subtitle">
                    Authorized ShopSherpa platform operators only
                </p>

                {error && (
                    <FeedbackBanner
                        type="error"
                        message={error}
                        onDismiss={() => setError("")}
                    />
                )}

                <form className="auth-form" onSubmit={handleLogin}>
                    <div className="form-group">
                        <label className="form-label" htmlFor="admin-email">
                            Admin Email
                        </label>
                        <div className="input-icon-wrap">
                            <Mail size={17} />
                            <input
                                id="admin-email"
                                type="email"
                                className="form-input"
                                placeholder="admin@shopsherpa.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="admin-password">
                            Password
                        </label>
                        <div className="input-icon-wrap">
                            <Lock size={17} />
                            <input
                                id="admin-password"
                                type="password"
                                className="form-input"
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary btn-lg btn-block"
                        disabled={loading}
                    >
                        {loading ? "Signing in..." : "Sign In to Console"}
                        <ArrowRight size={17} />
                    </button>
                </form>

                <div className="auth-divider-links">
                    <button
                        type="button"
                        className="auth-link"
                        onClick={() => navigate("/")}
                    >
                        <Store size={14} />
                        Merchant Login
                    </button>
                    <button
                        type="button"
                        className="auth-link"
                        onClick={() => navigate("/shop")}
                    >
                        <ShoppingBag size={14} />
                        Customer Store
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AdminLogin;
