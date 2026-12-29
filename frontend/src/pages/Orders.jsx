
import { useEffect, useState } from "react";
import api from "../services/api";

function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const statuses = [
        "confirmed",
        "processing",
        "shipped",
        "out_for_delivery",
        "delivered",
        "cancelled"
    ];

    const fetchOrders = async () => {
        try {
            setLoading(true);
            setMessage("");

            const response = await api.get("/merchants/orders");
            setOrders(response.data.orders || []);

        } catch (error) {
            setMessage(
                error.response?.data?.error ||
                "Unable to fetch orders"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const updateStatus = async (itemId, status) => {
        try {
            await api.put(
                `/merchants/orders/${itemId}/status`,
                { status }
            );

            setOrders((previousOrders) =>
                previousOrders.map((order) =>
                    order.order_item_id === itemId
                        ? { ...order, status }
                        : order
                )
            );

            setMessage("Order status updated successfully!");

        } catch (error) {
            setMessage(
                error.response?.data?.error ||
                "Unable to update order status"
            );
        }
    };

    const formatStatus = (status) => {
        return status
            ?.replaceAll("_", " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    return (
        <div style={{
            maxWidth: "1100px",
            margin: "40px auto",
            padding: "20px"
        }}>

            <h1>Merchant Orders</h1>
            <p>Manage and track your customer orders.</p>

            <button onClick={fetchOrders}>
                Refresh Orders
            </button>

            {message && (
                <p style={{ marginTop: "15px" }}>
                    {message}
                </p>
            )}

            {loading ? (
                <p>Loading orders...</p>
            ) : orders.length === 0 ? (
                <p>No orders found.</p>
            ) : (
                orders.map((order) => (
                    <div
                        key={order.order_item_id}
                        style={{
                            border: "1px solid #ddd",
                            borderRadius: "10px",
                            padding: "20px",
                            marginTop: "20px",
                            background: "#fff"
                        }}
                    >
                        <h3>Order #{order.order_id}</h3>

                        <p>
                            <strong>Customer:</strong>{" "}
                            {order.customer_name}
                        </p>

                        <p>
                            <strong>Email:</strong>{" "}
                            {order.customer_email}
                        </p>

                        <p>
                            <strong>Product:</strong>{" "}
                            {order.product_name}
                        </p>

                        <p>
                            <strong>Quantity:</strong>{" "}
                            {order.quantity}
                        </p>

                        <p>
                            <strong>Subtotal:</strong>{" "}
                            ₹{order.subtotal}
                        </p>

                        <p>
                            <strong>Order Date:</strong>{" "}
                            {order.created_at
                                ? new Date(
                                    order.created_at
                                ).toLocaleString()
                                : "N/A"}
                        </p>

                        <p>
                            <strong>Current Status:</strong>{" "}
                            {formatStatus(order.status)}
                        </p>

                        <label>
                            Update Order Status:
                        </label>

                        <select
                            value={order.status}
                            onChange={(e) =>
                                updateStatus(
                                    order.order_item_id,
                                    e.target.value
                                )
                            }
                            style={{
                                display: "block",
                                padding: "10px",
                                marginTop: "8px",
                                minWidth: "200px"
                            }}
                        >
                            <option value="placed">
                                Placed
                            </option>

                            {statuses.map((status) => (
                                <option
                                    key={status}
                                    value={status}
                                >
                                    {formatStatus(status)}
                                </option>
                            ))}
                        </select>
                    </div>
                ))
            )}
        </div>
    );
}

export default Orders;
