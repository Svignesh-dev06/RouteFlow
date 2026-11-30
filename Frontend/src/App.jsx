import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import PublicLayout from './components/layout/PublicLayout';
import CustomerLayout from './components/layout/CustomerLayout';
import ProviderLayout from './components/layout/ProviderLayout';
import AdminLayout from './components/layout/AdminLayout';

// Public & Auth Pages
import LandingPage from './pages/public/LandingPage';
import FAQPage from './pages/public/FAQPage';
import TrackShipmentPage from './pages/public/TrackShipmentPage';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import NotFound from './pages/NotFound';
import LiveTracking from './pages/LiveTracking';

// Customer Portal
import CustomerDashboard from './pages/customer/CustomerDashboard';
import BookShipment from './pages/customer/BookShipment';
import CustomerShipments from './pages/customer/CustomerShipments';
import CustomerShipmentDetail from './pages/customer/CustomerShipmentDetail';
import CustomerTracking from './pages/customer/CustomerTracking';
import CustomerAddresses from './pages/customer/CustomerAddresses';
import CustomerProfile from './pages/customer/CustomerProfile';
import CustomerSupport from './pages/customer/CustomerSupport';
import CustomerNotifications from './pages/customer/CustomerNotifications';

// Provider Portal
import ProviderDashboard from './pages/provider/ProviderDashboard';
import ProviderRequests from './pages/provider/ProviderRequests';
import ProviderShipments from './pages/provider/ProviderShipments';
import ProviderAnalytics from './pages/provider/ProviderAnalytics';
import ProviderProfile from './pages/provider/ProviderProfile';
import ProviderSettings from './pages/provider/ProviderSettings';
import AutoAssign from './pages/AutoAssign';
import DeliveryProof from './pages/DeliveryProof';

// Shared Fleet Management (scoped by backend per role)
import Drivers from './pages/Drivers';
import Vehicles from './pages/Vehicles';
import RoutesPage from './pages/Routes';

// Admin Portal
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminProviders from './pages/admin/AdminProviders';
import AdminShipments from './pages/admin/AdminShipments';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminReports from './pages/admin/AdminReports';
import AdminSettings from './pages/admin/AdminSettings';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/track" element={<TrackShipmentPage />} />
          <Route path="/track/:trackingId" element={<TrackShipmentPage />} />
        </Route>

        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Customer Portal */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <CustomerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/customer/dashboard" replace />} />
          <Route path="dashboard" element={<CustomerDashboard />} />
          <Route path="book-shipment" element={<BookShipment />} />
          <Route path="shipments" element={<CustomerShipments />} />
          <Route path="shipments/:id" element={<CustomerShipmentDetail />} />
          <Route path="tracking" element={<CustomerTracking />} />
          <Route path="live-tracking" element={<LiveTracking />} />
          <Route path="addresses" element={<CustomerAddresses />} />
          <Route path="notifications" element={<CustomerNotifications />} />
          <Route path="profile" element={<CustomerProfile />} />
          <Route path="support" element={<CustomerSupport />} />
        </Route>

        {/* Logistics Provider Portal */}
        <Route
          path="/provider"
          element={
            <ProtectedRoute allowedRoles={['provider']}>
              <ProviderLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/provider/dashboard" replace />} />
          <Route path="dashboard" element={<ProviderDashboard />} />
          <Route path="requests" element={<ProviderRequests />} />
          <Route path="shipments" element={<ProviderShipments />} />
          <Route path="history" element={<ProviderShipments historyOnly />} />
          <Route path="live-tracking" element={<LiveTracking />} />
          <Route path="drivers" element={<Drivers />} />
          <Route path="vehicles" element={<Vehicles />} />
          <Route path="routes" element={<RoutesPage />} />
          <Route path="analytics" element={<ProviderAnalytics />} />
          <Route path="profile" element={<ProviderProfile />} />
          <Route path="settings" element={<ProviderSettings />} />
          <Route path="shipments/:id/auto-assign" element={<AutoAssign />} />
          <Route path="shipments/:id/delivery-proof" element={<DeliveryProof />} />
        </Route>

        {/* Platform Admin Portal */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="providers" element={<AdminProviders />} />
          <Route path="shipments" element={<AdminShipments />} />
          <Route path="live-tracking" element={<LiveTracking />} />
          <Route path="drivers" element={<Drivers />} />
          <Route path="vehicles" element={<Vehicles />} />
          <Route path="routes" element={<RoutesPage />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
