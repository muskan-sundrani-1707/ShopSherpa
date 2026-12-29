import { formatStatusLabel } from "../utils/cart";

const VARIANT_MAP = {
    active: "status-success",
    delivered: "status-success",
    completed: "status-success",
    in_stock: "status-success",
    under_review: "status-warning",
    processing: "status-warning",
    details_complete: "status-info",
    confirmed: "status-info",
    shipped: "status-info",
    out_for_delivery: "status-info",
    placed: "status-neutral",
    registered: "status-neutral",
    inactive: "status-danger",
    rejected: "status-danger",
    cancelled: "status-danger",
    out_of_stock: "status-danger",
    ai: "status-ai"
};

function StatusBadge({ status, label, variant, dot = true }) {
    const key = String(status || "").toLowerCase().replaceAll(" ", "_");
    const resolvedVariant = variant || VARIANT_MAP[key] || "status-neutral";

    return (
        <span className={`status-badge ${resolvedVariant}`}>
            {dot && <span className="status-dot" />}
            {label || formatStatusLabel(status)}
        </span>
    );
}

export default StatusBadge;
