import { useCallback, useEffect, useState } from "react";
import {
    Package,
    Plus,
    RefreshCw,
    X,
    Pencil,
    Ban,
    CheckCircle2
} from "lucide-react";
import api from "../services/api";
import { formatCurrency } from "../utils/cart";
import MerchantLayout from "../components/MerchantLayout";
import StatusBadge from "../components/StatusBadge";
import FeedbackBanner from "../components/FeedbackBanner";

const EMPTY_FORM = {
    name: "",
    category: "",
    description: "",
    price: "",
    stock_quantity: "",
    image_url: ""
};

function Products() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [feedback, setFeedback] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [confirmDeactivateId, setConfirmDeactivateId] = useState(null);
    const [formData, setFormData] = useState(EMPTY_FORM);

    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            const response = await api.get("/products/");
            setProducts(response.data.products || []);
        } catch (err) {
            setFeedback({
                type: "error",
                message: err.response?.data?.error || "Unable to load products."
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        api.get("/products/")
            .then((res) => {
                if (active) setProducts(res.data.products || []);
            })
            .catch((err) => {
                if (active) {
                    setFeedback({
                        type: "error",
                        message: err.response?.data?.error || "Unable to load products."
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

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleAdd = () => {
        setEditingProduct(null);
        setFormData(EMPTY_FORM);
        setFeedback(null);
        setShowForm(true);
    };

    const handleEdit = (product) => {
        setEditingProduct(product);
        setFormData({
            name: product.name,
            category: product.category,
            description: product.description || "",
            price: product.price,
            stock_quantity: product.stock_quantity,
            image_url: product.image_url || ""
        });
        setFeedback(null);
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setFeedback(null);

        const payload = {
            name: formData.name,
            category: formData.category,
            description: formData.description || null,
            price: Number(formData.price),
            stock_quantity: Number(formData.stock_quantity),
            image_url: formData.image_url.trim() || null
        };

        try {
            if (editingProduct) {
                await api.put(`/products/${editingProduct.id}`, payload);
                setFeedback({ type: "success", message: "Product updated successfully!" });
            } else {
                await api.post("/products/", payload);
                setFeedback({ type: "success", message: "Product added successfully!" });
            }

            setShowForm(false);
            setEditingProduct(null);
            setFormData(EMPTY_FORM);
            await fetchProducts();
        } catch (err) {
            setFeedback({
                type: "error",
                message: err.response?.data?.error || "Unable to save product."
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeactivate = async (product) => {
        try {
            setFeedback(null);
            await api.delete(`/products/${product.id}`);
            setConfirmDeactivateId(null);
            setFeedback({ type: "success", message: `${product.name} deactivated.` });
            await fetchProducts();
        } catch (err) {
            setFeedback({
                type: "error",
                message: err.response?.data?.error || "Unable to deactivate product."
            });
        }
    };

    const handleReactivate = async (product) => {
        try {
            setFeedback(null);
            await api.put(`/products/${product.id}`, { status: "active" });
            setFeedback({ type: "success", message: `${product.name} reactivated.` });
            await fetchProducts();
        } catch (err) {
            setFeedback({
                type: "error",
                message: err.response?.data?.error || "Unable to reactivate product."
            });
        }
    };

    const activeCount = products.filter((p) => p.status === "active").length;

    return (
        <MerchantLayout>
            <div className="page-head">
                <div>
                    <h1>Products Management</h1>
                    <p>Add, update, and control visibility for your store catalog.</p>
                </div>
                <div className="page-head-actions">
                    <button type="button" className="btn btn-secondary" onClick={fetchProducts}>
                        <RefreshCw size={16} />
                        Refresh
                    </button>
                    <button type="button" className="btn btn-primary" onClick={handleAdd}>
                        <Plus size={16} />
                        Add Product
                    </button>
                </div>
            </div>

            {feedback && (
                <FeedbackBanner
                    type={feedback.type}
                    message={feedback.message}
                    onDismiss={() => setFeedback(null)}
                />
            )}

            {/* SUMMARY */}
            <div className="kpi-grid kpi-grid-3">
                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Total Products</span>
                        <div className="kpi-icon icon-brand"><Package size={19} /></div>
                    </div>
                    <div className="kpi-value tabular">{products.length}</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Active Products</span>
                        <div className="kpi-icon icon-green"><CheckCircle2 size={19} /></div>
                    </div>
                    <div className="kpi-value tabular">{activeCount}</div>
                </div>
                <div className="kpi-card">
                    <div className="kpi-top">
                        <span className="kpi-label">Inactive Products</span>
                        <div className="kpi-icon icon-red"><Ban size={19} /></div>
                    </div>
                    <div className="kpi-value tabular">{products.length - activeCount}</div>
                </div>
            </div>

            {/* ADD / EDIT FORM */}
            {showForm && (
                <section className="card card-pad" style={{ marginBottom: 24 }}>
                    <div className="card-header">
                        <div>
                            <h2>{editingProduct ? `Edit "${editingProduct.name}"` : "Add New Product"}</h2>
                            <p>Complete product details improve AI recommendation accuracy.</p>
                        </div>
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                                setShowForm(false);
                                setEditingProduct(null);
                                setFormData(EMPTY_FORM);
                            }}
                        >
                            <X size={18} />
                            Close
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="form-grid-2">
                            <div className="form-group">
                                <label className="form-label">Product Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    className="form-input"
                                    placeholder="e.g. Wireless Optical Mouse"
                                    value={formData.name}
                                    onChange={handleChange}
                                    maxLength={200}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Category</label>
                                <input
                                    type="text"
                                    name="category"
                                    className="form-input"
                                    placeholder="e.g. Electronics"
                                    value={formData.category}
                                    onChange={handleChange}
                                    maxLength={100}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Price (₹)</label>
                                <input
                                    type="number"
                                    name="price"
                                    className="form-input tabular"
                                    min="0.01"
                                    step="0.01"
                                    placeholder="799.00"
                                    value={formData.price}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Stock Quantity</label>
                                <input
                                    type="number"
                                    name="stock_quantity"
                                    className="form-input tabular"
                                    min="0"
                                    step="1"
                                    placeholder="25"
                                    value={formData.stock_quantity}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group span-2">
                                <label className="form-label">Image URL (optional)</label>
                                <input
                                    type="url"
                                    name="image_url"
                                    className="form-input"
                                    placeholder="https://example.com/product-image.jpg"
                                    value={formData.image_url}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="form-group span-2">
                                <label className="form-label">Description</label>
                                <textarea
                                    name="description"
                                    className="form-textarea"
                                    placeholder="Describe key features, specs, and materials for better AI matching..."
                                    value={formData.description}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                            <button type="submit" className="btn btn-primary" disabled={submitting}>
                                {submitting
                                    ? "Saving..."
                                    : editingProduct
                                        ? "Update Product"
                                        : "Save Product"}
                            </button>
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => {
                                    setShowForm(false);
                                    setEditingProduct(null);
                                    setFormData(EMPTY_FORM);
                                }}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* TABLE */}
            <section className="card card-pad">
                <div className="card-header">
                    <h2>All Products</h2>
                </div>

                {loading ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="skeleton" style={{ height: 48 }} />
                        ))}
                    </div>
                ) : products.length === 0 ? (
                    <div className="empty-state-card">
                        <div className="empty-state-icon"><Package size={28} /></div>
                        <h3>No products yet</h3>
                        <p>Add your first product manually or use CSV Upload for bulk imports.</p>
                        <button type="button" className="btn btn-primary" onClick={handleAdd}>
                            <Plus size={16} />
                            Add Product
                        </button>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Product</th>
                                    <th>Category</th>
                                    <th>Price</th>
                                    <th>Stock</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr key={product.id}>
                                        <td className="tabular">#{product.id}</td>
                                        <td>
                                            <span className="cell-primary">{product.name}</span>
                                            <span className="cell-sub">
                                                {(product.description || "").slice(0, 56)}
                                            </span>
                                        </td>
                                        <td>{product.category}</td>
                                        <td className="tabular" style={{ fontWeight: 700 }}>
                                            {formatCurrency(product.price)}
                                        </td>
                                        <td className="tabular">{product.stock_quantity}</td>
                                        <td>
                                            <StatusBadge status={product.status} />
                                        </td>
                                        <td>
                                            <div className="row-actions">
                                                <button
                                                    type="button"
                                                    className="btn btn-soft btn-sm"
                                                    onClick={() => handleEdit(product)}
                                                >
                                                    <Pencil size={14} />
                                                    Edit
                                                </button>

                                                {product.status === "active" ? (
                                                    confirmDeactivateId === product.id ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                className="btn btn-danger-solid btn-sm"
                                                                onClick={() => handleDeactivate(product)}
                                                            >
                                                                Confirm
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn btn-secondary btn-sm"
                                                                onClick={() => setConfirmDeactivateId(null)}
                                                            >
                                                                Cancel
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="btn btn-danger btn-sm"
                                                            onClick={() => setConfirmDeactivateId(product.id)}
                                                        >
                                                            <Ban size={14} />
                                                            Deactivate
                                                        </button>
                                                    )
                                                ) : (
                                                    <button
                                                        type="button"
                                                        className="btn btn-success btn-sm"
                                                        onClick={() => handleReactivate(product)}
                                                    >
                                                        <CheckCircle2 size={14} />
                                                        Activate
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </MerchantLayout>
    );
}

export default Products;
