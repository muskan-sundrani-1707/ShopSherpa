
import { useEffect, useState } from "react";
import {
    Truck,
    RotateCcw,
    Plus,
    Pencil,
    Trash2,
    X,
    Save,
    RefreshCw
} from "lucide-react";

import api from "../services/api";

function Rules() {
    const [deliveryRules, setDeliveryRules] = useState([]);
    const [returnRules, setReturnRules] = useState([]);

    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const [deliveryForm, setDeliveryForm] = useState({
        area_pin_code: "",
        delivery_days: "",
        delivery_charge: ""
    });

    const [returnForm, setReturnForm] = useState({
        return_days: "",
        conditions: ""
    });

    const [editingDeliveryId, setEditingDeliveryId] = useState(null);
    const [editingReturnId, setEditingReturnId] = useState(null);

    // =================================
    // FETCH ALL RULES
    // =================================

    const fetchRules = async () => {
        try {
            setLoading(true);
            setError("");

            const [deliveryResponse, returnResponse] =
                await Promise.all([
                    api.get("/rules/delivery"),
                    api.get("/rules/return")
                ]);

            setDeliveryRules(
                deliveryResponse.data.delivery_rules || []
            );

            setReturnRules(
                returnResponse.data.return_rules || []
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load rules."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRules();
    }, []);

    // =================================
    // DELIVERY FORM
    // =================================

    const handleDeliveryChange = (e) => {
        setDeliveryForm({
            ...deliveryForm,
            [e.target.name]: e.target.value
        });
    };

    const handleDeliverySubmit = async (e) => {
        e.preventDefault();

        try {
            setError("");
            setMessage("");

            const payload = {
                area_pin_code: deliveryForm.area_pin_code,
                delivery_days: Number(deliveryForm.delivery_days),
                delivery_charge: Number(deliveryForm.delivery_charge)
            };

            if (editingDeliveryId) {
                await api.put(
                    `/rules/delivery/${editingDeliveryId}`,
                    payload
                );

                setMessage("Delivery rule updated successfully!");
            } else {
                await api.post("/rules/delivery", payload);

                setMessage("Delivery rule added successfully!");
            }

            setDeliveryForm({
                area_pin_code: "",
                delivery_days: "",
                delivery_charge: ""
            });

            setEditingDeliveryId(null);

            await fetchRules();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save delivery rule."
            );
        }
    };

    const editDeliveryRule = (rule) => {
        setDeliveryForm({
            area_pin_code: rule.area_pin_code,
            delivery_days: rule.delivery_days,
            delivery_charge: rule.delivery_charge
        });

        setEditingDeliveryId(rule.id);
        setMessage("");
        setError("");
    };

    const deleteDeliveryRule = async (id) => {
        if (!window.confirm("Are you sure you want to delete this delivery rule?")) {
            return;
        }

        try {
            setError("");
            await api.delete(`/rules/delivery/${id}`);

            setMessage("Delivery rule deleted successfully!");
            await fetchRules();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete delivery rule."
            );
        }
    };

    // =================================
    // RETURN FORM
    // =================================

    const handleReturnChange = (e) => {
        setReturnForm({
            ...returnForm,
            [e.target.name]: e.target.value
        });
    };

    const handleReturnSubmit = async (e) => {
        e.preventDefault();

        try {
            setError("");
            setMessage("");

            const payload = {
                return_days: Number(returnForm.return_days),
                conditions: returnForm.conditions
            };

            if (editingReturnId) {
                await api.put(
                    `/rules/return/${editingReturnId}`,
                    payload
                );

                setMessage("Return rule updated successfully!");
            } else {
                await api.post("/rules/return", payload);

                setMessage("Return rule added successfully!");
            }

            setReturnForm({
                return_days: "",
                conditions: ""
            });

            setEditingReturnId(null);

            await fetchRules();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save return rule."
            );
        }
    };

    const editReturnRule = (rule) => {
        setReturnForm({
            return_days: rule.return_days,
            conditions: rule.conditions
        });

        setEditingReturnId(rule.id);
        setMessage("");
        setError("");
    };

    const deleteReturnRule = async (id) => {
        if (!window.confirm("Are you sure you want to delete this return rule?")) {
            return;
        }

        try {
            setError("");
            await api.delete(`/rules/return/${id}`);

            setMessage("Return rule deleted successfully!");
            await fetchRules();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete return rule."
            );
        }
    };

    // =================================
    // CANCEL EDITING
    // =================================

    const cancelDeliveryEdit = () => {
        setEditingDeliveryId(null);

        setDeliveryForm({
            area_pin_code: "",
            delivery_days: "",
            delivery_charge: ""
        });
    };

    const cancelReturnEdit = () => {
        setEditingReturnId(null);

        setReturnForm({
            return_days: "",
            conditions: ""
        });
    };

    // =================================
    // UI
    // =================================

    return (
        <div className="rules-page">

            <div className="rules-header">
                <div>
                    <h1>Delivery & Return Rules</h1>
                    <p>Manage your store's delivery and return policies.</p>
                </div>

                <button
                    className="rules-refresh-btn"
                    onClick={fetchRules}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {message && (
                <div className="rules-success">
                    {message}
                </div>
            )}

            {error && (
                <div className="rules-error">
                    {error}
                </div>
            )}

            {loading ? (
                <p className="rules-loading">Loading rules...</p>
            ) : (
                <>
                    {/* DELIVERY RULES */}

                    <section className="rules-section">

                        <div className="rules-section-header">
                            <div className="rules-icon">
                                <Truck size={25} />
                            </div>

                            <div>
                                <h2>Delivery Rules</h2>
                                <p>Manage PIN code-wise delivery charges and time.</p>
                            </div>
                        </div>

                        <form
                            className="rules-form"
                            onSubmit={handleDeliverySubmit}
                        >
                            <div className="rules-form-grid">

                                <div className="rules-field">
                                    <label>Area PIN Code</label>
                                    <input
                                        type="text"
                                        name="area_pin_code"
                                        placeholder="Enter 6-digit PIN code"
                                        value={deliveryForm.area_pin_code}
                                        onChange={handleDeliveryChange}
                                        maxLength="6"
                                        pattern="[0-9]{6}"
                                        required
                                    />
                                </div>

                                <div className="rules-field">
                                    <label>Delivery Days</label>
                                    <input
                                        type="number"
                                        name="delivery_days"
                                        placeholder="Enter delivery days"
                                        value={deliveryForm.delivery_days}
                                        onChange={handleDeliveryChange}
                                        min="1"
                                        required
                                    />
                                </div>

                                <div className="rules-field">
                                    <label>Delivery Charge (₹)</label>
                                    <input
                                        type="number"
                                        name="delivery_charge"
                                        placeholder="Enter delivery charge"
                                        value={deliveryForm.delivery_charge}
                                        onChange={handleDeliveryChange}
                                        min="0"
                                        step="0.01"
                                        required
                                    />
                                </div>

                            </div>

                            <div className="rules-form-actions">
                                <button type="submit" className="rules-submit-btn">
                                    {editingDeliveryId ? (
                                        <>
                                            <Save size={16} />
                                            Update Rule
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={16} />
                                            Add Delivery Rule
                                        </>
                                    )}
                                </button>

                                {editingDeliveryId && (
                                    <button
                                        type="button"
                                        className="rules-cancel-btn"
                                        onClick={cancelDeliveryEdit}
                                    >
                                        <X size={16} />
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>

                        <div className="rules-table-container">
                            <table className="rules-table">
                                <thead>
                                    <tr>
                                        <th>PIN Code</th>
                                        <th>Delivery Days</th>
                                        <th>Charge</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {deliveryRules.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" className="rules-empty">
                                                No delivery rules found.
                                            </td>
                                        </tr>
                                    ) : (
                                        deliveryRules.map((rule) => (
                                            <tr key={rule.id}>
                                                <td>{rule.area_pin_code}</td>
                                                <td>{rule.delivery_days} days</td>
                                                <td>
                                                    {rule.delivery_charge === 0
                                                        ? "Free"
                                                        : `₹${rule.delivery_charge}`}
                                                </td>
                                                <td>
                                                    <div className="rules-actions">
                                                        <button
                                                            className="rules-edit-btn"
                                                            onClick={() => editDeliveryRule(rule)}
                                                            title="Edit"
                                                        >
                                                            <Pencil size={16} />
                                                        </button>

                                                        <button
                                                            className="rules-delete-btn"
                                                            onClick={() => deleteDeliveryRule(rule.id)}
                                                            title="Delete"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                    </section>

                    {/* RETURN RULES */}

                    <section className="rules-section">

                        <div className="rules-section-header">
                            <div className="rules-icon return-icon">
                                <RotateCcw size={25} />
                            </div>

                            <div>
                                <h2>Return Rules</h2>
                                <p>Set return periods and conditions for your products.</p>
                            </div>
                        </div>

                        <form
                            className="rules-form"
                            onSubmit={handleReturnSubmit}
                        >
                            <div className="rules-form-grid return-form-grid">

                                <div className="rules-field">
                                    <label>Return Period (Days)</label>
                                    <input
                                        type="number"
                                        name="return_days"
                                        placeholder="Enter return days"
                                        value={returnForm.return_days}
                                        onChange={handleReturnChange}
                                        min="0"
                                        required
                                    />
                                </div>

                                <div className="rules-field conditions-field">
                                    <label>Return Conditions</label>
                                    <textarea
                                        name="conditions"
                                        placeholder="Enter return conditions..."
                                        value={returnForm.conditions}
                                        onChange={handleReturnChange}
                                        rows="3"
                                        required
                                    />
                                </div>

                            </div>

                            <div className="rules-form-actions">
                                <button type="submit" className="rules-submit-btn">
                                    {editingReturnId ? (
                                        <>
                                            <Save size={16} />
                                            Update Rule
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={16} />
                                            Add Return Rule
                                        </>
                                    )}
                                </button>

                                {editingReturnId && (
                                    <button
                                        type="button"
                                        className="rules-cancel-btn"
                                        onClick={cancelReturnEdit}
                                    >
                                        <X size={16} />
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>

                        <div className="rules-table-container">
                            <table className="rules-table">
                                <thead>
                                    <tr>
                                        <th>Return Period</th>
                                        <th>Conditions</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {returnRules.length === 0 ? (
                                        <tr>
                                            <td colSpan="3" className="rules-empty">
                                                No return rules found.
                                            </td>
                                        </tr>
                                    ) : (
                                        returnRules.map((rule) => (
                                            <tr key={rule.id}>
                                                <td>{rule.return_days} days</td>
                                                <td>{rule.conditions}</td>
                                                <td>
                                                    <div className="rules-actions">
                                                        <button
                                                            className="rules-edit-btn"
                                                            onClick={() => editReturnRule(rule)}
                                                            title="Edit"
                                                        >
                                                            <Pencil size={16} />
                                                        </button>

                                                        <button
                                                            className="rules-delete-btn"
                                                            onClick={() => deleteReturnRule(rule.id)}
                                                            title="Delete"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                    </section>
                </>
            )}

        </div>
    );
}

export default Rules;
