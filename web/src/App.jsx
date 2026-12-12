import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthScreen from './components/AuthScreen';
import DashboardShell from './components/DashboardShell';
import AdminDashboard from './components/AdminDashboard';

function AppContent() {
  const { user, loading, toast } = useAuth();

  if (loading) {
    return (
      <div
        className="brand-gradient"
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          gap: '1rem',
        }}
      >
        <img src="/assets/logo.png" alt="e-TRASH" style={{ width: 96, height: 96, objectFit: 'contain' }} />
        <div style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
          e-TRASH
        </div>
        <div style={{ opacity: 0.85, fontSize: '0.9rem' }}>Uttarakhand Waste Management System</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: 0.8, fontSize: '0.84rem', marginTop: 4 }}>
          <span className="auth-spinner" style={{ width: 16, height: 16, borderColor: 'rgba(255,255,255,0.4)', borderTopColor: '#fff' }} />
          Connecting to Firebase…
        </div>
      </div>
    );
  }

  return (
    <>
      {!user && <AuthScreen />}
      {user?.role === 'admin' && <AdminDashboard />}
      {user?.role === 'user'  && <DashboardShell />}
      {user && !['admin','user'].includes(user.role) && <DashboardShell />}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
