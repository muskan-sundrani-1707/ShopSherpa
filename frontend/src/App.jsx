
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Products from "./pages/Products";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import UploadHistory from "./pages/UploadHistory";
import Rules from "./pages/Rules";
import Settings from "./pages/Settings";

import CustomerSearch from "./pages/CustomerSearch";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";

import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AllMerchants from "./pages/AllMerchants";
import MerchantDetails from "./pages/MerchantDetails";
import MyOrders from "./pages/MyOrders";
import Orders from "./pages/Orders";
function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* Merchant Routes */}
                <Route path="/" element={<Login />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/products" element={<Products />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/upload" element={<Upload />} />
                <Route path="/upload-history" element={<UploadHistory />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/rules" element={<Rules />} />

                {/* Customer Routes */}
                <Route path="/shop" element={<CustomerSearch />} />

                <Route
                    path="/shop/product/:productId"
                    element={<ProductDetails />}
                />

                <Route path="/shop/cart" element={<Cart />} />

                <Route
                    path="/shop/checkout"
                    element={<Checkout />}
                />
                <Route
    path="/shop/orders"
    element={<MyOrders />}
/>

                {/* Admin Routes */}
                <Route path="/admin/login" element={<AdminLogin />} />

                <Route
                    path="/admin/dashboard"
                    element={<AdminDashboard />}
                />

                <Route
                    path="/admin/merchants"
                    element={<AllMerchants />}
                />

                <Route
                    path="/admin/merchants/:merchantId"
                    element={<MerchantDetails />}
                />

            </Routes>
        </BrowserRouter>
    );
}

export default App;
