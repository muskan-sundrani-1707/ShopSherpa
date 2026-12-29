import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react";

const ICON_MAP = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info
};

function FeedbackBanner({ type = "info", message, onDismiss, action }) {
    if (!message) return null;

    const Icon = ICON_MAP[type] || Info;

    return (
        <div
            className={`feedback-banner feedback-${type}`}
            role={type === "error" ? "alert" : "status"}
        >
            <div className="feedback-banner-left">
                <Icon size={18} style={{ flexShrink: 0 }} />
                <span>{message}</span>
            </div>

            <div className="feedback-banner-actions">
                {action}
                {onDismiss && (
                    <button
                        type="button"
                        className="feedback-close"
                        onClick={onDismiss}
                        aria-label="Dismiss message"
                    >
                        <X size={16} />
                    </button>
                )}
            </div>
        </div>
    );
}

export default FeedbackBanner;
