
import { useEffect, useState } from "react";
import {
    Package,
    Plus,
    RefreshCw,
    X,
    Pencil,
    Ban
} from "lucide-react";

import api from "../services/api";

function Products() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const emptyForm = {
        name: "",
        category: "",
        description: "",
        price: "",
        stock_quantity: ""
    };

    const [formData, setFormData] = useState(emptyForm);

    // FETCH PRODUCTS
    const fetchProducts = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/products/");

            setProducts(response.data.products || []);

        } catch (err) {
            setError(
                err.response?.data?.error ||
                "Unable to load products."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    // HANDLE INPUT CHANGES
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // OPEN ADD FORM
    const handleAdd = () => {
        setEditingProduct(null);
        setFormData(emptyForm);
        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // OPEN EDIT FORM
    const handleEdit = (product) => {
        setEditingProduct(product);

        setFormData({
            name: product.name,
            category: product.category,
            description: product.description || "",
            price: product.price,
            stock_quantity: product.stock_quantity
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // ADD OR UPDATE PRODUCT
    const handleSubmit = async (e) => {
        e.preventDefault();

        setSubmitting(true);
        setError("");
        setSuccess("");

        const payload = {
            ...formData,
            price: Number(formData.price),
            stock_quantity: Number(formData.stock_quantity)
        };

        try {
            if (editingProduct) {
                await api.put(
                    `/products/${editingProduct.id}`,
                    payload
                );

                setSuccess("Product updated successfully!");

            } else {
                await api.post("/products/", payload);

                setSuccess("Product added successfully!");
            }

            setShowForm(false);
            setEditingProduct(null);
            setFormData(emptyForm);

            await fetchProducts();

        } catch (err) {
            setError(
                err.response?.data?.error ||
                "Unable to save product."
            );
        } finally {
            setSubmitting(false);
        }
    };

    // DEACTIVATE PRODUCT
    const handleDeactivate = async (product) => {
        const confirmed = window.confirm(
            `Are you sure you want to deactivate ${product.name}?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.delete(`/products/${product.id}`);

            setSuccess("Product deactivated successfully!");

            await fetchProducts();

        } catch (err) {
            setError(
                err.response?.data?.error ||
                "Unable to deactivate product."
            );
        }
    };

    // CLOSE FORM
    const handleCancel = () => {
        setShowForm(false);
        setEditingProduct(null);
        setFormData(emptyForm);
        setError("");
    };

    return (
        <div className="products-page">

            {/* HEADER */}
            <div className="products-header">
                <div>
                    <h1>Products Management</h1>
                    <p>View and manage your product catalogue.</p>
                </div>

                <div>
                    <button onClick={handleAdd}>
                        <Plus size={18} />
                        Add Product
                    </button>

                    <button onClick={fetchProducts}>
                        <RefreshCw size={18} />
                        Refresh
                    </button>
                </div>
            </div>

            {/* SUCCESS MESSAGE */}
            {success && (
                <p className="success-message">
                    {success}
                </p>
            )}

            {/* ERROR MESSAGE */}
            {error && (
                <p className="error-message">
                    {error}
                </p>
            )}

            {/* ADD / EDIT FORM */}
            {showForm && (
                <div className="products-table-container">

                    <h2>
                        {editingProduct
                            ? "Edit Product"
                            : "Add New Product"}
                    </h2>

                    <form onSubmit={handleSubmit}>

                        <label>Product Name</label>
                        <input
                            type="text"
                            name="name"
                            placeholder="Enter product name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />

                        <label>Category</label>
                        <input
                            type="text"
                            name="category"
                            placeholder="Enter category"
                            value={formData.category}
                            onChange={handleChange}
                            required
                        />

                        <label>Description</label>
                        <textarea
                            name="description"
                            placeholder="Enter product description"
                            value={formData.description}
                            onChange={handleChange}
                        />

                        <label>Price (₹)</label>
                        <input
                            type="number"
                            name="price"
                            placeholder="Enter price"
                            min="0.01"
                            step="0.01"
                            value={formData.price}
                            onChange={handleChange}
                            required
                        />

                        <label>Stock Quantity</label>
                        <input
                            type="number"
                            name="stock_quantity"
                            placeholder="Enter stock quantity"
                            min="0"
                            step="1"
                            value={formData.stock_quantity}
                            onChange={handleChange}
                            required
                        />

                        <button
                            type="submit"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Saving..."
                                : editingProduct
                                    ? "Update Product"
                                    : "Save Product"}
                        </button>

                        <button
                            type="button"
                            onClick={handleCancel}
                        >
                            <X size={16} />
                            Cancel
                        </button>

                    </form>
                </div>
            )}

            {/* PRODUCT SUMMARY */}
            <div className="products-summary">
                <Package size={25} />

                <div>
                    <h3>{products.length}</h3>
                    <p>Total Products</p>
                </div>
            </div>

            {/* PRODUCTS TABLE */}
            <div className="products-table-container">

                <h2>All Products</h2>

                {loading ? (
                    <p>Loading products...</p>

                ) : products.length === 0 ? (
                    <p>No products found. Add your first product!</p>

                ) : (

                    <table className="products-table">

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Product Name</th>
                                <th>Category</th>
                                <th>Price</th>
                                <th>Stock</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {products.map((product) => (
                                <tr key={product.id}>

                                    <td>{product.id}</td>

                                    <td>{product.name}</td>

                                    <td>{product.category}</td>

                                    <td>₹{product.price}</td>

                                    <td>{product.stock_quantity}</td>

                                    <td>
                                        <span
                                            className={`product-status ${product.status}`}
                                        >
                                            {product.status}
                                        </span>
                                    </td>

                                    {/* ACTION COLUMN */}
                                    <td>
                                        <button
                                            onClick={() => handleEdit(product)}
                                        >
                                            <Pencil size={15} />
                                            Edit
                                        </button>

                                        {product.status === "active" && (
                                            <button
                                                onClick={() =>
                                                    handleDeactivate(product)
                                                }
                                            >
                                                <Ban size={15} />
                                                Deactivate
                                            </button>
                                        )}
                                    </td>

                                </tr>
                            ))}
                        </tbody>

                    </table>
                )}

            </div>

        </div>
    );
}

export default Products;
