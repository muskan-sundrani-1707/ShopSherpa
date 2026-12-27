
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
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AllMerchants from "./pages/AllMerchants";
import MerchantDetails from "./pages/MerchantDetails";
function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/products" element={<Products />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/upload" element={<Upload />} />
                <Route path="/upload-history" element={<UploadHistory />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/rules" element={<Rules />} />
                <Route path="/shop" element={<CustomerSearch />} />
                <Route path="/admin/login" element={<AdminLogin />} />
<Route path="/admin/dashboard" element={<AdminDashboard />} />
<Route path="/admin/merchants" element={<AllMerchants />} />
<Route
    path="/admin/merchants/:merchantId"
    element={<MerchantDetails />}
/>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
