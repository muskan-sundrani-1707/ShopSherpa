
import axios from "axios";

const api = axios.create({
    baseURL: "http://127.0.0.1:5000/api",
    headers: {
        "Content-Type": "application/json"
    }
});

// Automatically attach merchant JWT only when
// the request does not already contain an Authorization token.
api.interceptors.request.use((config) => {

    const token = localStorage.getItem("access_token");

    // Preserve explicitly supplied customer verification token
    const hasAuthorization =
        config.headers?.Authorization ||
        config.headers?.authorization;

    if (token && !hasAuthorization) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export default api;
