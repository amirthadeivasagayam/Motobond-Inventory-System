import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ErrorBoundary, Skeleton, ToastProvider } from './components';
import LandingPage from './pages/LandingPage';

const EmployeeLayout = lazy(() => import('./layout/EmployeeLayout'));
const AdminLayout = lazy(() => import('./layout/AdminLayout'));
const InventoryPage = lazy(() => import('./pages/employee/InventoryPage'));
const ReceiveStockPage = lazy(() => import('./pages/employee/ReceiveStockPage'));
const CutStockPage = lazy(() => import('./pages/employee/CutStockPage'));
const HistoryPage = lazy(() => import('./pages/employee/HistoryPage'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const ProductsPage = lazy(() => import('./pages/admin/ProductsPage'));
const VendorsPage = lazy(() => import('./pages/admin/VendorsPage'));
const VendorDetailPage = lazy(() => import('./pages/admin/VendorDetailPage'));
const AlertsPage = lazy(() => import('./pages/admin/AlertsPage'));
const RollsPage = lazy(() => import('./pages/admin/RollsPage'));
const PortalsPage = lazy(() => import('./pages/PortalsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function RouteFallback() {
  return (
    <div style={{ padding: '24px', maxWidth: '960px', margin: '0 auto' }}>
      <Skeleton count={4} height="36px" />
    </div>
  );
}

function App() {
  return (
    <HelmetProvider>
      <ErrorBoundary>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/portals" element={<PortalsPage />} />

                <Route path="/employee" element={<EmployeeLayout />}>
                  <Route index element={<InventoryPage />} />
                  <Route path="receive" element={<ReceiveStockPage />} />
                  <Route path="cut" element={<CutStockPage />} />
                  <Route path="history" element={<HistoryPage />} />
                  <Route path="*" element={<Navigate to="/employee" replace />} />
                </Route>

                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="alerts" element={<AlertsPage />} />
                  <Route path="products" element={<ProductsPage />} />
                  <Route path="vendors" element={<VendorsPage />} />
                  <Route path="vendors/:id" element={<VendorDetailPage />} />
                  <Route path="rolls" element={<RollsPage />} />
                  <Route path="inventory" element={<InventoryPage />} />
                  <Route path="receive" element={<ReceiveStockPage />} />
                  <Route path="cut" element={<CutStockPage />} />
                  <Route path="history" element={<HistoryPage />} />
                  <Route path="*" element={<Navigate to="/admin" replace />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </ErrorBoundary>
    </HelmetProvider>
  );
}

export default App;
