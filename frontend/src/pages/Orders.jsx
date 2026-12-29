import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShoppingBag } from "lucide-react";
import api from "../services/api";
import { formatCurrency, formatStatusLabel } from "../utils/cart";
import MerchantLayout from "../components/MerchantLayout";
import StatusBadge from "../components/StatusBadge";
import FeedbackBanner from "../components/FeedbackBanner";

const STATUS_OPTIONS = [
    "confirmed",
    "processing",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled"
];

function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            const response = await api.get("/merchants/orders");
            setOrders(response.data.orders || []);
        } catch (error) {
            setFeedback({
                type: "error",
                message: error.response?.data?.error || "Unable to fetch orders."
            });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        api.get("/merchants/orders")
            .then((res) => {
                if (active) setOrders(res.data.orders || []);
            })
            .catch((error) => {
                if (active) {
                    setFeedback({
                        type: "error",
                        message: error.response?.data?.error || "Unable to fetch orders."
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

    const updateStatus = async (itemId, status) => {
        try {
            setUpdatingId(itemId);
            setFeedback(null);

            await api.put(`/merchants/orders/${itemId}/status`, { status });

            setOrders((previous) =>
                previous.map((order) =>
                    order.order_item_id === itemId ? { ...order, status } : order
                )
            );

            setFeedback({
                type: "success",
                message: `Order item updated to ${formatStatusLabel(status)}.`
            });
        } catch (error) {
            setFeedback({
                type: "error",
                message: error.response?.data?.error || "Unable to update order status."
            });
        } finally {
            setUpdatingId(null);
        }
    };

    return (
        <MerchantLayout>
            <div className="page-head">
                <div>
                    <h1>Merchant Orders</h1>
                    <p>Manage fulfillment status for every ordered item in your store.</p>
                </div>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={fetchOrders}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh Orders
                </button>
            </div>

            {feedback && (
                <FeedbackBanner
                    type={feedback.type}
                    message={feedback.message}
                    onDismiss={() => setFeedback(null)}
                />
            )}

            <section className="card card-pad">
                {loading ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="skeleton" style={{ height: 54 }} />
                        ))}
                    </div>
                ) : orders.length === 0 ? (
                    <div className="empty-state-card">
                        <div className="empty-state-icon">
                            <ShoppingBag size={28} />
                        </div>
                        <h3>No orders received yet</h3>
                        <p>When customers place orders for your products, they’ll appear here.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Order</th>
                                    <th>Customer</th>
                                    <th>Product</th>
                                    <th>Subtotal</th>
                                    <th>Status</th>
                                    <th>Update Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => {
                                    const isTerminal =
                                        order.status === "delivered" ||
                                        order.status === "cancelled";

                                    return (
                                        <tr key={order.order_item_id}>
                                            <td>
                                                <span className="cell-primary tabular">
                                                    #{order.order_id}
                                                </span>
                                                <span className="cell-sub">
                                                    {order.created_at
                                                        ? new Date(order.created_at).toLocaleDateString()
                                                        : "N/A"}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="cell-primary">
                                                    {order.customer_name}
                                                </span>
                                                <span className="cell-sub">
                                                    {order.customer_email}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="cell-primary">
                                                    {order.product_name}
                                                </span>
                                                <span className="cell-sub tabular">
                                                    Qty: {order.quantity}
                                                </span>
                                            </td>
                                            <td className="tabular" style={{ fontWeight: 700 }}>
                                                {formatCurrency(order.subtotal)}
                                            </td>
                                            <td>
                                                <StatusBadge status={order.status} />
                                            </td>
                                            <td>
                                                <select
                                                    className="form-select"
                                                    style={{ minWidth: 165, padding: "7px 10px" }}
                                                    value={order.status}
                                                    disabled={isTerminal || updatingId === order.order_item_id}
                                                    onChange={(e) =>
                                                        updateStatus(
                                                            order.order_item_id,
                                                            e.target.value
                                                        )
                                                    }
                                                >
                                                    <option value="placed">Placed</option>
                                                    {STATUS_OPTIONS.map((status) => (
                                                        <option key={status} value={status}>
                                                            {formatStatusLabel(status)}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </MerchantLayout>
    );
}

export default Orders;
