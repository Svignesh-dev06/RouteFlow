import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Loader from './components/common/Loader';
import ProtectedRoute from './components/common/ProtectedRoute';

const PublicLayout = lazy(() => import('./components/layout/PublicLayout'));
const CustomerLayout = lazy(() => import('./components/layout/CustomerLayout'));
const ProviderLayout = lazy(() => import('./components/layout/ProviderLayout'));
const DriverLayout = lazy(() => import('./components/layout/DriverLayout'));
const AdminLayout = lazy(() => import('./components/layout/AdminLayout'));

const LandingPage = lazy(() => import('./pages/public/LandingPage'));
const FAQPage = lazy(() => import('./pages/public/FAQPage'));
const TrackShipmentPage = lazy(() => import('./pages/public/TrackShipmentPage'));
const AppearanceSettings = lazy(() => import('./pages/AppearanceSettings'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const NotFound = lazy(() => import('./pages/NotFound'));
const LiveTracking = lazy(() => import('./pages/LiveTracking'));

// Customer Portal
const CustomerDashboard = lazy(() => import('./pages/customer/CustomerDashboard'));
const CustomerProviders = lazy(() => import('./pages/customer/CustomerProviders'));
const BookShipment = lazy(() => import('./pages/customer/BookShipment'));
const CustomerShipments = lazy(() => import('./pages/customer/CustomerShipments'));
const CustomerShipmentDetail = lazy(() => import('./pages/customer/CustomerShipmentDetail'));
const CustomerQuotations = lazy(() => import('./pages/customer/CustomerQuotations'));
const CustomerTracking = lazy(() => import('./pages/customer/CustomerTracking'));
const CustomerAddresses = lazy(() => import('./pages/customer/CustomerAddresses'));
const CustomerProfile = lazy(() => import('./pages/customer/CustomerProfile'));
const CustomerSupport = lazy(() => import('./pages/customer/CustomerSupport'));
const CustomerNotifications = lazy(() => import('./pages/customer/CustomerNotifications'));

// Provider Portal
const ProviderDashboard = lazy(() => import('./pages/provider/ProviderDashboard'));
const ProviderRequests = lazy(() => import('./pages/provider/ProviderRequests'));
const ProviderQuotations = lazy(() => import('./pages/provider/ProviderQuotations'));
const ProviderShipments = lazy(() => import('./pages/provider/ProviderShipments'));
const ProviderAnalytics = lazy(() => import('./pages/provider/ProviderAnalytics'));
const ProviderProfile = lazy(() => import('./pages/provider/ProviderProfile'));
const ProviderSettings = lazy(() => import('./pages/provider/ProviderSettings'));
const AutoAssign = lazy(() => import('./pages/AutoAssign'));
const DeliveryProof = lazy(() => import('./pages/DeliveryProof'));

// Driver Portal
const DriverDashboard = lazy(() => import('./pages/driver/DriverDashboard'));
const DriverTrips = lazy(() => import('./pages/driver/DriverTrips'));
const DriverTripDetail = lazy(() => import('./pages/driver/DriverTripDetail'));
const DriverTracking = lazy(() => import('./pages/driver/DriverTracking'));
const DriverProfile = lazy(() => import('./pages/driver/DriverProfile'));

// Shared Fleet
const Drivers = lazy(() => import('./pages/Drivers'));
const Vehicles = lazy(() => import('./pages/Vehicles'));
const RoutesPage = lazy(() => import('./pages/Routes'));

// Admin Portal
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminCustomers = lazy(() => import('./pages/admin/AdminCustomers'));
const AdminProviders = lazy(() => import('./pages/admin/AdminProviders'));
const AdminShipments = lazy(() => import('./pages/admin/AdminShipments'));
const AdminAnalytics = lazy(() => import('./pages/admin/AdminAnalytics'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loader text="Loading page..." />}>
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
            <Route path="providers" element={<CustomerProviders />} />
            <Route path="book-shipment" element={<BookShipment />} />
            <Route path="shipments" element={<CustomerShipments />} />
            <Route path="shipments/:id" element={<CustomerShipmentDetail />} />
            <Route path="quotations" element={<CustomerQuotations />} />
            <Route path="tracking" element={<CustomerTracking />} />
            <Route path="live-tracking" element={<LiveTracking />} />
            <Route path="addresses" element={<CustomerAddresses />} />
            <Route path="notifications" element={<CustomerNotifications />} />
            <Route path="profile" element={<CustomerProfile />} />
            <Route path="appearance" element={<AppearanceSettings />} />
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
            <Route path="quotations" element={<ProviderQuotations />} />
            <Route path="shipments" element={<ProviderShipments />} />
            <Route path="history" element={<ProviderShipments historyOnly />} />
            <Route path="live-tracking" element={<LiveTracking />} />
            <Route path="drivers" element={<Drivers />} />
            <Route path="vehicles" element={<Vehicles />} />
            <Route path="routes" element={<RoutesPage />} />
            <Route path="analytics" element={<ProviderAnalytics />} />
            <Route path="profile" element={<ProviderProfile />} />
            <Route path="settings" element={<ProviderSettings />} />
            <Route path="appearance" element={<AppearanceSettings />} />
            <Route path="shipments/:id/auto-assign" element={<AutoAssign />} />
            <Route path="shipments/:id/delivery-proof" element={<DeliveryProof />} />
          </Route>

          {/* Driver Mobile-First Portal */}
          <Route
            path="/driver"
            element={
              <ProtectedRoute allowedRoles={['driver']}>
                <DriverLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/driver/dashboard" replace />} />
            <Route path="dashboard" element={<DriverDashboard />} />
            <Route path="trips" element={<DriverTrips />} />
            <Route path="trips/:id" element={<DriverTripDetail />} />
            <Route path="tracking" element={<DriverTracking />} />
            <Route path="profile" element={<DriverProfile />} />
            <Route path="appearance" element={<AppearanceSettings />} />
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
            <Route path="appearance" element={<AppearanceSettings />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
