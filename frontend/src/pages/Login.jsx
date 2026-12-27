
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { Store, Lock, Mail } from "lucide-react";

function Login() {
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
            const response = await api.post("/merchants/login", {
                email,
                password
            });

            localStorage.setItem(
                "access_token",
                response.data.access_token
            );

            navigate("/dashboard");

        } catch (err) {
            setError(
                err.response?.data?.error || "Login failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">

                <div className="login-logo">
                    <Store size={32} />
                </div>

                <h1>ShopSherpa</h1>
                <p className="login-subtitle">
                    Merchant Portal
                </p>

                <form onSubmit={handleLogin}>

                    <label>Email Address</label>
                    <div className="input-group">
                        <Mail size={18} />
                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <label>Password</label>
                    <div className="input-group">
                        <Lock size={18} />
                        <input
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && (
                        <p className="error-message">{error}</p>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? "Signing in..." : "Sign In"}
                    </button>

                </form>

                <p className="login-footer">
                    AI-Powered Shopping and Product Intelligence
                </p>

            </div>
        </div>
    );
}

export default Login;
