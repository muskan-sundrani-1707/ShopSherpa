
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ShieldCheck, Lock, Mail } from "lucide-react";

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
            const response = await axios.post(
                "http://127.0.0.1:5000/api/admin/login",
                {
                    email,
                    password
                }
            );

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
        <div className="admin-login-page">
            <div className="admin-login-card">

                <div className="admin-login-icon">
                    <ShieldCheck size={32} />
                </div>

                <h1>ShopSherpa</h1>
                <p className="admin-login-subtitle">
                    Platform Administration
                </p>

                <h2>Admin Login</h2>
                <p className="admin-login-description">
                    Sign in to manage the ShopSherpa platform.
                </p>

                <form onSubmit={handleLogin}>

                    <label>Email Address</label>
                    <div className="admin-input-wrapper">
                        <Mail size={18} />
                        <input
                            type="email"
                            placeholder="Enter admin email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <label>Password</label>
                    <div className="admin-input-wrapper">
                        <Lock size={18} />
                        <input
                            type="password"
                            placeholder="Enter password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && (
                        <p className="admin-login-error">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="admin-login-button"
                    >
                        {loading ? "Signing in..." : "Sign In"}
                    </button>

                </form>

                <p className="admin-login-footer">
                    Authorized platform operators only
                </p>

            </div>
        </div>
    );
}

export default AdminLogin;
