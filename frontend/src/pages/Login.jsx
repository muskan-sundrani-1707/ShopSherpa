import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Store,
    Lock,
    Mail,
    User,
    Building2,
    Phone,
    MapPin,
    ArrowRight,
    ShieldCheck,
    ShoppingBag
} from "lucide-react";
import api from "../services/api";
import FeedbackBanner from "../components/FeedbackBanner";

const EMPTY_REG = {
    owner_name: "",
    email: "",
    password: "",
    legal_name: "",
    trade_name: "",
    gstin: "",
    address: "",
    pin_code: "",
    support_email: "",
    support_phone: "",
    area_pin_code: "",
    delivery_days: "3",
    delivery_charge: "0",
    return_days: "7",
    return_conditions: "Item must be unused in original packaging"
};

function Login() {
    const navigate = useNavigate();

    const [mode, setMode] = useState("login"); // "login" | "register"
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [reg, setReg] = useState(EMPTY_REG);
    const [feedback, setFeedback] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setFeedback(null);
        setLoading(true);

        try {
            const response = await api.post("/merchants/login", {
                email,
                password
            });

            localStorage.setItem("access_token", response.data.access_token);
            navigate("/dashboard");
        } catch (err) {
            setFeedback({
                type: "error",
                message:
                    err.response?.data?.error || "Login failed. Please try again."
            });
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setFeedback(null);
        setLoading(true);

        try {
            const payload = {
                owner_name: reg.owner_name,
                email: reg.email,
                password: reg.password,
                legal_name: reg.legal_name,
                trade_name: reg.trade_name,
                gstin: reg.gstin.trim() || null,
                address: reg.address,
                pin_code: reg.pin_code,
                support_email: reg.support_email,
                support_phone: reg.support_phone,
                delivery_rules: [
                    {
                        area_pin_code: reg.area_pin_code || reg.pin_code,
                        delivery_days: Number(reg.delivery_days),
                        delivery_charge: Number(reg.delivery_charge)
                    }
                ],
                return_days: Number(reg.return_days),
                return_conditions: reg.return_conditions
            };

            await api.post("/merchants/register", payload);

            setMode("login");
            setEmail(reg.email);
            setPassword("");
            setReg(EMPTY_REG);
            setFeedback({
                type: "success",
                message:
                    "Merchant account created! Sign in to complete your profile and submit for review."
            });
        } catch (err) {
            setFeedback({
                type: "error",
                message:
                    err.response?.data?.error ||
                    "Registration failed. Please verify your details."
            });
        } finally {
            setLoading(false);
        }
    };

    const updateReg = (e) => {
        setReg((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    return (
        <div className="auth-page">
            <div className={`auth-card ${mode === "register" ? "auth-card-wide" : ""}`}>
                <div className="auth-icon">
                    <Store size={26} />
                </div>

                <h1>ShopSherpa</h1>
                <p className="auth-subtitle">
                    {mode === "login"
                        ? "Merchant Studio — Sign in to manage your store"
                        : "Create your Merchant Studio account"}
                </p>

                {feedback && (
                    <FeedbackBanner
                        type={feedback.type}
                        message={feedback.message}
                        onDismiss={() => setFeedback(null)}
                    />
                )}

                {mode === "login" ? (
                    <form className="auth-form" onSubmit={handleLogin}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="login-email">
                                Email Address
                            </label>
                            <div className="input-icon-wrap">
                                <Mail size={17} />
                                <input
                                    id="login-email"
                                    type="email"
                                    className="form-input"
                                    placeholder="merchant@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="login-password">
                                Password
                            </label>
                            <div className="input-icon-wrap">
                                <Lock size={17} />
                                <input
                                    id="login-password"
                                    type="password"
                                    className="form-input"
                                    placeholder="Enter your password"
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
                            {loading ? "Signing in..." : "Sign In"}
                            <ArrowRight size={17} />
                        </button>
                    </form>
                ) : (
                    <form className="auth-form" onSubmit={handleRegister}>
                        <div className="auth-grid">
                            <div className="form-group">
                                <label className="form-label">Owner Full Name</label>
                                <div className="input-icon-wrap">
                                    <User size={16} />
                                    <input
                                        name="owner_name"
                                        className="form-input"
                                        value={reg.owner_name}
                                        onChange={updateReg}
                                        placeholder="Your full name"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Login Email</label>
                                <div className="input-icon-wrap">
                                    <Mail size={16} />
                                    <input
                                        type="email"
                                        name="email"
                                        className="form-input"
                                        value={reg.email}
                                        onChange={updateReg}
                                        placeholder="you@store.com"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Password (min 8 chars)</label>
                                <div className="input-icon-wrap">
                                    <Lock size={16} />
                                    <input
                                        type="password"
                                        name="password"
                                        minLength={8}
                                        className="form-input"
                                        value={reg.password}
                                        onChange={updateReg}
                                        placeholder="Create a strong password"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">GSTIN (optional)</label>
                                <input
                                    name="gstin"
                                    className="form-input"
                                    value={reg.gstin}
                                    onChange={updateReg}
                                    placeholder="27ABCDE1234F1Z5"
                                    maxLength={15}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Legal Business Name</label>
                                <div className="input-icon-wrap">
                                    <Building2 size={16} />
                                    <input
                                        name="legal_name"
                                        className="form-input"
                                        value={reg.legal_name}
                                        onChange={updateReg}
                                        placeholder="Acme Retail Pvt Ltd"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Store / Trade Name</label>
                                <div className="input-icon-wrap">
                                    <Store size={16} />
                                    <input
                                        name="trade_name"
                                        className="form-input"
                                        value={reg.trade_name}
                                        onChange={updateReg}
                                        placeholder="Acme Store"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Support Email</label>
                                <div className="input-icon-wrap">
                                    <Mail size={16} />
                                    <input
                                        type="email"
                                        name="support_email"
                                        className="form-input"
                                        value={reg.support_email}
                                        onChange={updateReg}
                                        placeholder="support@store.com"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Support Phone</label>
                                <div className="input-icon-wrap">
                                    <Phone size={16} />
                                    <input
                                        name="support_phone"
                                        className="form-input"
                                        value={reg.support_phone}
                                        onChange={updateReg}
                                        placeholder="9876543210"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group span-2">
                                <label className="form-label">Business Address</label>
                                <div className="input-icon-wrap">
                                    <MapPin size={16} />
                                    <input
                                        name="address"
                                        className="form-input"
                                        value={reg.address}
                                        onChange={updateReg}
                                        placeholder="Full street address and city"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Business PIN Code</label>
                                <input
                                    name="pin_code"
                                    className="form-input tabular"
                                    value={reg.pin_code}
                                    onChange={(e) => {
                                        if (/^\d{0,6}$/.test(e.target.value)) updateReg(e);
                                    }}
                                    placeholder="400001"
                                    maxLength={6}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Default Delivery PIN</label>
                                <input
                                    name="area_pin_code"
                                    className="form-input tabular"
                                    value={reg.area_pin_code}
                                    onChange={(e) => {
                                        if (/^\d{0,6}$/.test(e.target.value)) updateReg(e);
                                    }}
                                    placeholder="Same as business PIN"
                                    maxLength={6}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Delivery Days</label>
                                <input
                                    type="number"
                                    min="1"
                                    name="delivery_days"
                                    className="form-input"
                                    value={reg.delivery_days}
                                    onChange={updateReg}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Delivery Charge (₹)</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    name="delivery_charge"
                                    className="form-input"
                                    value={reg.delivery_charge}
                                    onChange={updateReg}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Return Window (Days)</label>
                                <input
                                    type="number"
                                    min="0"
                                    name="return_days"
                                    className="form-input"
                                    value={reg.return_days}
                                    onChange={updateReg}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Return Conditions</label>
                                <input
                                    name="return_conditions"
                                    className="form-input"
                                    value={reg.return_conditions}
                                    onChange={updateReg}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary btn-lg btn-block"
                            disabled={loading}
                        >
                            {loading ? "Creating Account..." : "Register Merchant Store"}
                            <ArrowRight size={17} />
                        </button>
                    </form>
                )}

                <div className="auth-divider-links">
                    <button
                        type="button"
                        className="auth-link"
                        onClick={() => {
                            setMode((m) => (m === "login" ? "register" : "login"));
                            setFeedback(null);
                        }}
                    >
                        {mode === "login"
                            ? "New seller? Register store"
                            : "Already registered? Sign in"}
                    </button>

                    <div style={{ display: "flex", gap: 14 }}>
                        <button
                            type="button"
                            className="auth-link"
                            onClick={() => navigate("/shop")}
                        >
                            <ShoppingBag size={14} />
                            Shop
                        </button>
                        <button
                            type="button"
                            className="auth-link"
                            style={{ color: "var(--text-muted)" }}
                            onClick={() => navigate("/admin/login")}
                        >
                            <ShieldCheck size={14} />
                            Admin
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;
