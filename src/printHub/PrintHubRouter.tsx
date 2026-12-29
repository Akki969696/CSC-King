import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import type { Lang } from '../data/catalog';
import { PrintHubProvider } from './PrintHubContext';
import { PrintHubErrorBoundary } from './PrintHubErrorBoundary';
import { PrintHubLandingPage } from './pages/PrintHubLandingPage';
import { PrintHubUploadPage } from './pages/PrintHubUploadPage';
import { PrintHubOrderSummaryPage } from './pages/PrintHubOrderSummaryPage';
import { PrintHubOrderSuccessPage } from './pages/PrintHubOrderSuccessPage';
import { PrintHubTrackOrderPage } from './pages/PrintHubTrackOrderPage';
import { PrintHubAdminLoginPage } from './admin/PrintHubAdminLoginPage';
import { PrintHubAdminDashboardPage } from './admin/PrintHubAdminDashboardPage';
import { PrintHubAdminOrdersPage } from './admin/PrintHubAdminOrdersPage';
import { PrintHubAdminPrintQueuePage } from './admin/PrintHubAdminPrintQueuePage';
import { PrintHubAdminPaymentsPage } from './admin/PrintHubAdminPaymentsPage';
import { PrintHubAdminCustomersPage } from './admin/PrintHubAdminCustomersPage';
import { PrintHubAdminReportsPage } from './admin/PrintHubAdminReportsPage';
import { PrintHubAdminSettingsPage } from './admin/PrintHubAdminSettingsPage';

interface PrintHubRouterProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubRouter({ lang, onChangeLang }: PrintHubRouterProps) {
  return (
    <PrintHubErrorBoundary>
      <PrintHubProvider>
        <Routes>
          {/* Customer Portal Routes */}
          <Route index element={<PrintHubLandingPage lang={lang} onChangeLang={onChangeLang} />} />
          <Route path="upload" element={<PrintHubUploadPage lang={lang} onChangeLang={onChangeLang} />} />
          <Route
            path="order-summary"
            element={<PrintHubOrderSummaryPage lang={lang} onChangeLang={onChangeLang} />}
          />
          <Route
            path="order-success"
            element={<PrintHubOrderSuccessPage lang={lang} onChangeLang={onChangeLang} />}
          />
          <Route
            path="track-order"
            element={<PrintHubTrackOrderPage lang={lang} onChangeLang={onChangeLang} />}
          />

          {/* Shopkeeper Admin Routes */}
          <Route
            path="admin"
            element={<Navigate to="/print-hub/admin/dashboard" replace />}
          />
          <Route
            path="admin/login"
            element={<PrintHubAdminLoginPage lang={lang} onChangeLang={onChangeLang} />}
          />
          <Route
            path="admin/dashboard"
            element={<PrintHubAdminDashboardPage lang={lang} onChangeLang={onChangeLang} />}
          />
          <Route
            path="admin/orders"
            element={<PrintHubAdminOrdersPage lang={lang} onChangeLang={onChangeLang} />}
          />
          <Route
            path="admin/print-queue"
            element={<PrintHubAdminPrintQueuePage lang={lang} onChangeLang={onChangeLang} />}
          />
          <Route
            path="admin/payments"
            element={<PrintHubAdminPaymentsPage lang={lang} onChangeLang={onChangeLang} />}
          />
          <Route
            path="admin/customers"
            element={<PrintHubAdminCustomersPage lang={lang} onChangeLang={onChangeLang} />}
          />
          <Route
            path="admin/reports"
            element={<PrintHubAdminReportsPage lang={lang} onChangeLang={onChangeLang} />}
          />
          <Route
            path="admin/settings"
            element={<PrintHubAdminSettingsPage lang={lang} onChangeLang={onChangeLang} />}
          />

          <Route path="*" element={<Navigate to="/print-hub" replace />} />
        </Routes>
      </PrintHubProvider>
    </PrintHubErrorBoundary>
  );
}
