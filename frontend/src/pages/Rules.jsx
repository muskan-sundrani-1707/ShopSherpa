import { useCallback, useEffect, useState } from "react";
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
import { formatCurrency } from "../utils/cart";
import MerchantLayout from "../components/MerchantLayout";
import FeedbackBanner from "../components/FeedbackBanner";

function Rules() {
    const [deliveryRules, setDeliveryRules] = useState([]);
    const [returnRules, setReturnRules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [feedback, setFeedback] = useState(null);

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
    const [confirmDeleteDelivery, setConfirmDeleteDelivery] = useState(null);
    const [confirmDeleteReturn, setConfirmDeleteReturn] = useState(null);

    const fetchRules = useCallback(async () => {
        try {
            setLoading(true);
            const [deliveryRes, returnRes] = await Promise.all([
                api.get("/rules/delivery"),
                api.get("/rules/return")
            ]);
            setDeliveryRules(deliveryRes.data.delivery_rules || []);
            setReturnRules(returnRes.data.return_rules || []);
        } catch (err) {
            setFeedback({
                type: "error",
                message:
                    err.response?.data?.error ||
                    err.response?.data?.message ||
                    "Unable to load rules."
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        Promise.all([api.get("/rules/delivery"), api.get("/rules/return")])
            .then(([d, r]) => {
                if (!active) return;
                setDeliveryRules(d.data.delivery_rules || []);
                setReturnRules(r.data.return_rules || []);
            })
            .catch((err) => {
                if (active) {
                    setFeedback({
                        type: "error",
                        message:
                            err.response?.data?.error ||
                            err.response?.data?.message ||
                            "Unable to load rules."
                    });
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handleDeliverySubmit = async (e) => {
        e.preventDefault();
        try {
            setFeedback(null);
            const payload = {
                area_pin_code: deliveryForm.area_pin_code,
                delivery_days: Number(deliveryForm.delivery_days),
                delivery_charge: Number(deliveryForm.delivery_charge)
            };

            if (editingDeliveryId) {
                await api.put(`/rules/delivery/${editingDeliveryId}`, payload);
                setFeedback({ type: "success", message: "Delivery rule updated!" });
            } else {
                await api.post("/rules/delivery", payload);
                setFeedback({ type: "success", message: "Delivery rule added!" });
            }

            setDeliveryForm({ area_pin_code: "", delivery_days: "", delivery_charge: "" });
            setEditingDeliveryId(null);
            await fetchRules();
        } catch (err) {
            setFeedback({
                type: "error",
                message:
                    err.response?.data?.error ||
                    err.response?.data?.message ||
                    "Unable to save delivery rule."
            });
        }
    };

    const handleReturnSubmit = async (e) => {
        e.preventDefault();
        try {
            setFeedback(null);
            const payload = {
                return_days: Number(returnForm.return_days),
                conditions: returnForm.conditions
            };

            if (editingReturnId) {
                await api.put(`/rules/return/${editingReturnId}`, payload);
                setFeedback({ type: "success", message: "Return rule updated!" });
            } else {
                await api.post("/rules/return", payload);
                setFeedback({ type: "success", message: "Return rule added!" });
            }

            setReturnForm({ return_days: "", conditions: "" });
            setEditingReturnId(null);
            await fetchRules();
        } catch (err) {
            setFeedback({
                type: "error",
                message:
                    err.response?.data?.error ||
                    err.response?.data?.message ||
                    "Unable to save return rule."
            });
        }
    };

    const deleteDelivery = async (id) => {
        try {
            await api.delete(`/rules/delivery/${id}`);
            setConfirmDeleteDelivery(null);
            setFeedback({ type: "success", message: "Delivery rule deleted." });
            await fetchRules();
        } catch (err) {
            setFeedback({
                type: "error",
                message:
                    err.response?.data?.error ||
                    err.response?.data?.message ||
                    "Unable to delete delivery rule."
            });
        }
    };

    const deleteReturn = async (id) => {
        try {
            await api.delete(`/rules/return/${id}`);
            setConfirmDeleteReturn(null);
            setFeedback({ type: "success", message: "Return rule deleted." });
            await fetchRules();
        } catch (err) {
            setFeedback({
                type: "error",
                message:
                    err.response?.data?.error ||
                    err.response?.data?.message ||
                    "Unable to delete return rule."
            });
        }
    };

    return (
        <MerchantLayout>
            <div className="page-head">
                <div>
                    <h1>Delivery &amp; Return Rules</h1>
                    <p>Configure PIN code shipping timelines, charges, and return conditions.</p>
                </div>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={fetchRules}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {feedback && (
                <FeedbackBanner
                    type={feedback.type}
                    message={feedback.message}
                    onDismiss={() => setFeedback(null)}
                />
            )}

            {loading ? (
                <div className="skeleton" style={{ height: 220 }} />
            ) : (
                <>
                    {/* DELIVERY RULES */}
                    <section className="card card-pad" style={{ marginBottom: 24 }}>
                        <div className="card-header">
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                <div className="kpi-icon icon-blue"><Truck size={20} /></div>
                                <div>
                                    <h2>Delivery Rules</h2>
                                    <p>Define PIN code-wise delivery charges and SLA days.</p>
                                </div>
                            </div>
                        </div>

                        <form onSubmit={handleDeliverySubmit} style={{ marginBottom: 22 }}>
                            <div className="form-grid-3">
                                <div className="form-group">
                                    <label className="form-label">Area PIN Code</label>
                                    <input
                                        type="text"
                                        className="form-input tabular"
                                        placeholder="400001"
                                        maxLength={6}
                                        value={deliveryForm.area_pin_code}
                                        onChange={(e) => {
                                            if (/^\d{0,6}$/.test(e.target.value)) {
                                                setDeliveryForm({
                                                    ...deliveryForm,
                                                    area_pin_code: e.target.value
                                                });
                                            }
                                        }}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Delivery Days</label>
                                    <input
                                        type="number"
                                        min="1"
                                        className="form-input tabular"
                                        placeholder="3"
                                        value={deliveryForm.delivery_days}
                                        onChange={(e) =>
                                            setDeliveryForm({
                                                ...deliveryForm,
                                                delivery_days: e.target.value
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Delivery Charge (₹)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="form-input tabular"
                                        placeholder="0 for Free"
                                        value={deliveryForm.delivery_charge}
                                        onChange={(e) =>
                                            setDeliveryForm({
                                                ...deliveryForm,
                                                delivery_charge: e.target.value
                                            })
                                        }
                                        required
                                    />
                                </div>
                            </div>
                            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                                <button type="submit" className="btn btn-primary btn-sm">
                                    {editingDeliveryId ? <Save size={15} /> : <Plus size={15} />}
                                    {editingDeliveryId ? "Update Rule" : "Add Delivery Rule"}
                                </button>
                                {editingDeliveryId && (
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => {
                                            setEditingDeliveryId(null);
                                            setDeliveryForm({ area_pin_code: "", delivery_days: "", delivery_charge: "" });
                                        }}
                                    >
                                        <X size={15} />
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>

                        <div className="table-wrap">
                            <table className="data-table">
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
                                            <td colSpan={4} style={{ textAlign: "center", padding: 24 }}>
                                                No delivery rules added yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        deliveryRules.map((rule) => (
                                            <tr key={rule.id}>
                                                <td className="tabular" style={{ fontWeight: 700 }}>{rule.area_pin_code}</td>
                                                <td className="tabular">{rule.delivery_days} day(s)</td>
                                                <td className="tabular">
                                                    {Number(rule.delivery_charge) === 0
                                                        ? "Free"
                                                        : formatCurrency(rule.delivery_charge)}
                                                </td>
                                                <td>
                                                    <div className="row-actions">
                                                        <button
                                                            type="button"
                                                            className="btn btn-soft btn-sm"
                                                            onClick={() => {
                                                                setEditingDeliveryId(rule.id);
                                                                setDeliveryForm({
                                                                    area_pin_code: rule.area_pin_code,
                                                                    delivery_days: rule.delivery_days,
                                                                    delivery_charge: rule.delivery_charge
                                                                });
                                                            }}
                                                        >
                                                            <Pencil size={14} />
                                                            Edit
                                                        </button>
                                                        {confirmDeleteDelivery === rule.id ? (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-danger-solid btn-sm"
                                                                    onClick={() => deleteDelivery(rule.id)}
                                                                >
                                                                    Confirm
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-secondary btn-sm"
                                                                    onClick={() => setConfirmDeleteDelivery(null)}
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                className="btn btn-danger btn-sm"
                                                                onClick={() => setConfirmDeleteDelivery(rule.id)}
                                                            >
                                                                <Trash2 size={14} />
                                                                Delete
                                                            </button>
                                                        )}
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
                    <section className="card card-pad">
                        <div className="card-header">
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                <div className="kpi-icon icon-ai"><RotateCcw size={20} /></div>
                                <div>
                                    <h2>Return Rules</h2>
                                    <p>Set return windows and eligibility conditions for your store.</p>
                                </div>
                            </div>
                        </div>

                        <form onSubmit={handleReturnSubmit} style={{ marginBottom: 22 }}>
                            <div className="form-grid-3">
                                <div className="form-group">
                                    <label className="form-label">Return Period (Days)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        className="form-input tabular"
                                        placeholder="7"
                                        value={returnForm.return_days}
                                        onChange={(e) =>
                                            setReturnForm({
                                                ...returnForm,
                                                return_days: e.target.value
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="form-group span-2">
                                    <label className="form-label">Conditions</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="e.g. Unused item with original tags and invoice"
                                        value={returnForm.conditions}
                                        onChange={(e) =>
                                            setReturnForm({
                                                ...returnForm,
                                                conditions: e.target.value
                                            })
                                        }
                                        required
                                    />
                                </div>
                            </div>
                            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                                <button type="submit" className="btn btn-primary btn-sm">
                                    {editingReturnId ? <Save size={15} /> : <Plus size={15} />}
                                    {editingReturnId ? "Update Rule" : "Add Return Rule"}
                                </button>
                                {editingReturnId && (
                                    <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() => {
                                            setEditingReturnId(null);
                                            setReturnForm({ return_days: "", conditions: "" });
                                        }}
                                    >
                                        <X size={15} />
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>

                        <div className="table-wrap">
                            <table className="data-table">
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
                                            <td colSpan={3} style={{ textAlign: "center", padding: 24 }}>
                                                No return rules added yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        returnRules.map((rule) => (
                                            <tr key={rule.id}>
                                                <td className="tabular" style={{ fontWeight: 700 }}>
                                                    {rule.return_days} day(s)
                                                </td>
                                                <td>{rule.conditions}</td>
                                                <td>
                                                    <div className="row-actions">
                                                        <button
                                                            type="button"
                                                            className="btn btn-soft btn-sm"
                                                            onClick={() => {
                                                                setEditingReturnId(rule.id);
                                                                setReturnForm({
                                                                    return_days: rule.return_days,
                                                                    conditions: rule.conditions
                                                                });
                                                            }}
                                                        >
                                                            <Pencil size={14} />
                                                            Edit
                                                        </button>
                                                        {confirmDeleteReturn === rule.id ? (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-danger-solid btn-sm"
                                                                    onClick={() => deleteReturn(rule.id)}
                                                                >
                                                                    Confirm
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-secondary btn-sm"
                                                                    onClick={() => setConfirmDeleteReturn(null)}
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                className="btn btn-danger btn-sm"
                                                                onClick={() => setConfirmDeleteReturn(rule.id)}
                                                            >
                                                                <Trash2 size={14} />
                                                                Delete
                                                            </button>
                                                        )}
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
        </MerchantLayout>
    );
}

export default Rules;
