import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { KostellaProvider, useKostella } from './context/KostellaContext';
import { AppRoute } from './types/kostelle';
import { isPendingApplicationStatus } from './utils/formatters';
import { AppNavigation } from './components/AppNavigation';
import { FeedbackToast, GetAppPopup } from './components/SharedWidgets';
import { LandingPage } from './pages/auth/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { SearchPage } from './pages/tenant/SearchPage';
import { DetailPage } from './pages/tenant/DetailPage';
import { ApplicationPage } from './pages/tenant/ApplicationPage';
import { RentalStatusPage } from './pages/tenant/RentalStatusPage';
import { PaymentPage } from './pages/tenant/PaymentPage';
import { NotificationsPage } from './pages/tenant/NotificationsPage';
import { AccountPage } from './pages/tenant/AccountPage';
import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage';
import { ManageRoomsPage } from './pages/owner/ManageRoomsPage';
import { OwnerBillingPage } from './pages/owner/OwnerBillingPage';
import { OwnerAccountPage } from './pages/owner/OwnerAccountPage';

const KostellaAppShell: React.FC = () => {
  const { userSession, enterAsGuestTenant, invoices, applications } = useKostella();

  const [route, setRoute] = useState<AppRoute>(() => {
    if (userSession.isLoggedIn && userSession.role === 'OWNER') {
      return { name: 'ownerDashboard' };
    }
    if ((userSession.isLoggedIn || userSession.isGuest) && userSession.role === 'TENANT') {
      return { name: 'search' };
    }
    return { name: 'landing' };
  });

  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);
  const [showGetAppPopup, setShowGetAppPopup] = useState(true);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      setToast({ message, type });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const isAuthScreen =
    route.name === 'landing' || route.name === 'login' || route.name === 'register';

  const isOwnerRoute =
    route.name === 'ownerDashboard' ||
    route.name === 'ownerManageRooms' ||
    route.name === 'ownerBilling' ||
    route.name === 'ownerAccount';

  // Badge counters for navigation
  const userEmail = userSession.email.trim().toLowerCase();
  const tenantUnpaidCount = useMemo(
    () =>
      invoices.filter(
        (i) =>
          i.tenantEmail.trim().toLowerCase() === userEmail &&
          (i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi')
      ).length,
    [invoices, userEmail]
  );

  const ownerUnpaidCount = useMemo(
    () =>
      invoices.filter(
        (i) => i.status === 'Belum dibayar' || i.status === 'Menunggu Verifikasi'
      ).length,
    [invoices]
  );

  const ownerPendingAppCount = useMemo(
    () => applications.filter((a) => isPendingApplicationStatus(a.status)).length,
    [applications]
  );

  const renderPage = () => {
    switch (route.name) {
      case 'landing':
        return (
          <LandingPage
            onExploreAsGuest={() => {
              enterAsGuestTenant();
              navigate({ name: 'search' });
            }}
            onNavigate={navigate}
          />
        );
      case 'login':
        return (
          <LoginPage
            initialRole={route.role}
            onNavigate={navigate}
            onShowToast={showToast}
          />
        );
      case 'register':
        return (
          <RegisterPage
            initialRole={route.role}
            onNavigate={navigate}
            onShowToast={showToast}
          />
        );
      case 'search':
        return <SearchPage onNavigate={navigate} />;
      case 'detail':
        return (
          <DetailPage
            kosId={route.kosId}
            onNavigate={navigate}
            onShowToast={showToast}
          />
        );
      case 'application':
        return (
          <ApplicationPage
            kosId={route.kosId}
            onNavigate={navigate}
            onShowToast={showToast}
          />
        );
      case 'rentalStatus':
        return <RentalStatusPage onNavigate={navigate} onShowToast={showToast} />;
      case 'payment':
        return (
          <PaymentPage
            invoiceId={route.invoiceId}
            onNavigate={navigate}
            onShowToast={showToast}
          />
        );
      case 'notifications':
        return <NotificationsPage onNavigate={navigate} />;
      case 'account':
        return <AccountPage onNavigate={navigate} onShowToast={showToast} />;
      case 'ownerDashboard':
        return <OwnerDashboardPage onNavigate={navigate} onShowToast={showToast} />;
      case 'ownerManageRooms':
        return <ManageRoomsPage onShowToast={showToast} />;
      case 'ownerBilling':
        return <OwnerBillingPage onShowToast={showToast} />;
      case 'ownerAccount':
        return <OwnerAccountPage onNavigate={navigate} onShowToast={showToast} />;
      default:
        return <SearchPage onNavigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111827]">
      {!isAuthScreen && (
        <AppNavigation
          role={isOwnerRoute || userSession.role === 'OWNER' ? 'OWNER' : 'TENANT'}
          currentRoute={route}
          onNavigate={navigate}
          userName={userSession.fullName}
          isGuest={userSession.isGuest || !userSession.isLoggedIn}
          unpaidCount={
            isOwnerRoute || userSession.role === 'OWNER'
              ? ownerUnpaidCount
              : tenantUnpaidCount
          }
          pendingAppCount={ownerPendingAppCount}
        />
      )}

      <main className={!isAuthScreen ? 'pb-20 md:pb-8' : ''}>{renderPage()}</main>

      <GetAppPopup open={showGetAppPopup} onClose={() => setShowGetAppPopup(false)} />

      <FeedbackToast
        message={toast?.message ?? null}
        type={toast?.type}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
};

export function App() {
  return (
    <KostellaProvider>
      <KostellaAppShell />
    </KostellaProvider>
  );
}

export default App;
