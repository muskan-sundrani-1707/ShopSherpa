
import axios from "axios";

const api = axios.create({
    baseURL: "http://127.0.0.1:5000/api",
    headers: {
        "Content-Type": "application/json"
    }
});

const PUBLIC_CUSTOMER_PATHS = [
    /^\/products\/search/,
    /^\/products\/\d+\/details/,
    /^\/products\/\d+\/recommendations/,
    /^\/orders\//
];

// Automatically attach merchant JWT only on protected merchant requests
// and never override an explicitly supplied Authorization header.
api.interceptors.request.use((config) => {

    const token = localStorage.getItem("access_token");
    const requestUrl = config.url || "";

    const isPublicCustomerRequest = PUBLIC_CUSTOMER_PATHS.some((pattern) =>
        pattern.test(requestUrl)
    );

    const hasAuthorization =
        config.headers?.Authorization ||
        config.headers?.authorization;

    if (token && !hasAuthorization && !isPublicCustomerRequest) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// Dedicated API client for platform admin routes (reads admin token from sessionStorage)
export const adminApi = axios.create({
    baseURL: "http://127.0.0.1:5000/api",
    headers: {
        "Content-Type": "application/json"
    }
});

adminApi.interceptors.request.use((config) => {
    const adminToken = sessionStorage.getItem("admin_access_token");
    if (adminToken) {
        config.headers.Authorization = `Bearer ${adminToken}`;
    }
    return config;
});

export default api;
