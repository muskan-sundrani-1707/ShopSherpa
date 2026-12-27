
import { useEffect, useState } from "react";
import { User, Save } from "lucide-react";
import api from "../services/api";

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
        support_phone: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetchProfile();
    }, []);

    
const fetchProfile = async () => {
    try {
        const response = await api.get("/merchants/profile");

        const profileData = response.data.profile || response.data;

        setProfile(profileData);

    } catch (error) {
        console.error("Profile fetch error:", error);

        setMessage(
            error.response?.data?.message || "Failed to load profile."
        );
    } finally {
        setLoading(false);
    }
};


    const handleChange = (e) => {
        const { name, value } = e.target;
        setProfile((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    
const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
        const {
            status,
            ...updatedProfile
        } = profile;

        const response = await api.put(
            "/merchants/profile",
            updatedProfile
        );

        setProfile(response.data.profile);
        setMessage("Profile updated successfully!");

    } catch (error) {
        console.error(
            "Profile update error:",
            error.response?.data || error.message
        );

        setMessage(
            error.response?.data?.message ||
            error.response?.data?.error ||
            "Failed to update profile."
        );

    } finally {
        setSaving(false);
    }
};


    const fields = [
        { name: "owner_name", label: "Owner Name" },
        { name: "email", label: "Email" },
        { name: "legal_name", label: "Legal Business Name" },
        { name: "trade_name", label: "Trade Name" },
        { name: "gstin", label: "GSTIN" },
        { name: "address", label: "Business Address" },
        { name: "pin_code", label: "PIN Code" },
        { name: "support_email", label: "Support Email" },
        { name: "support_phone", label: "Support Phone" }
    ];

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1>Merchant Profile</h1>
                    <p>View and manage your business information.</p>
                </div>
                <User size={28} />
            </div>

            {message && <p className="profile-message">{message}</p>}

            <form className="profile-form" onSubmit={handleSubmit}>
                <div className="profile-grid">
                    {fields.map((field) => (
                        <div className="profile-field" key={field.name}>
                            <label htmlFor={field.name}>
                                {field.label}
                            </label>
                            <input
                                id={field.name}
                                name={field.name}
                                value={profile[field.name] || ""}
                                onChange={handleChange}
                                required={field.name !== "gstin"}
                            />
                        </div>
                    ))}
                </div>

                <button type="submit" disabled={saving}>
                    <Save size={17} />
                    {saving ? "Saving..." : "Save Changes"}
                </button>
            </form>
        </div>
    );
}

export default Profile;
