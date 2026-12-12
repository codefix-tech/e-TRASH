import React, { useState } from 'react';
import {
  Bell,
  CalendarOff,
  CheckCircle2,
  FileWarning,
  Home,
  Info,
  LogOut,
  MapPin,
  Menu,
  MessageSquareText,
  Share2,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import HomeView from './HomeView';
import TrackView from './TrackView';
import ActionFormView from './ActionFormView';
import ProfileView from './ProfileView';
import AboutView from './AboutView';

export default function DashboardShell() {
  const {
    user,
    collectionStatus,
    verifyTodayCollection,
    activity,
    signOut,
    showToast,
  } = useAuth();
  const [activeTab, setActiveTab] = useState('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const openComplaintsCount = activity.complaints.filter((c) => c.status !== 'Resolved').length;
  const pendingVerification = collectionStatus.markedByCollector && !collectionStatus.verifiedByUser;

  const navItems = [
    { id: 'home', label: 'Dashboard', icon: Home },
    { id: 'track', label: 'Track Collector', icon: MapPin },
    {
      id: 'complaint',
      label: 'Complaints',
      icon: FileWarning,
      badge: openComplaintsCount > 0 ? openComplaintsCount : null,
    },
    {
      id: 'closure',
      label: 'Notify Closure',
      icon: CalendarOff,
      badge: activity.closures.length > 0 ? activity.closures.length : null,
    },
    { id: 'feedback', label: 'Feedback', icon: MessageSquareText },
    { id: 'profile', label: 'Profile & QR', icon: UserCircle },
    { id: 'about', label: 'About Us', icon: Info },
  ];

  const navigate = (tab) => {
    setActiveTab(tab);
    setDrawerOpen(false);
    setNotifOpen(false);
  };

  const handleShare = async () => {
    const shareText = `e-TRASH: Smart Household Waste Management\n${window.location.origin}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'e-TRASH', text: shareText, url: window.location.href });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await navigator.clipboard?.writeText(shareText);
    showToast('App link copied to clipboard!', 'success');
  };

  return (
    <div className="app-shell">
      {drawerOpen && <div className="sidebar-backdrop" onClick={() => setDrawerOpen(false)} />}

      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <img src="/assets/logo.png" alt="e-TRASH" />
          </div>
          <div>
            <div className="font-display" style={{ fontWeight: 800, fontSize: '1.1rem', lineHeight: 1.1 }}>
              e-TRASH
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>Civic Waste Portal</div>
          </div>
        </div>

        <div className="sidebar-profile-card" onClick={() => navigate('profile')} title="View Profile & QR">
          <Avatar src={user.avatarUrl} name={user.name} size={44} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontWeight: 600,
                fontSize: '0.92rem',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {user.name}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
              Ward {user.wardNo} · House {user.houseNo}
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Menu</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => navigate(item.id)}
              >
                <span className="nav-item-left">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== null && item.badge !== undefined && (
                  <span className="nav-badge">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div style={{ padding: '0.85rem 0.75rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <div
            style={{
              fontSize: '0.74rem',
              color: '#94a3b8',
              padding: '0 0.65rem 0.55rem',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>Connection</span>
            <span style={{ color: '#34d399', fontWeight: 600 }}>
              Live Firebase
            </span>
          </div>
          <button
            type="button"
            className="nav-item"
            onClick={signOut}
            style={{ color: '#fda4af' }}
          >
            <span className="nav-item-left">
              <LogOut size={18} />
              <span>Sign Out</span>
            </span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn menu-toggle"
              aria-label="Toggle menu"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              {drawerOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                {navItems.find((n) => n.id === activeTab)?.label || 'Dashboard'}
              </h1>
            </div>
            <span className="pill pill-green" style={{ display: 'inline-flex' }}>
              Ward {user.wardNo} · House {user.houseNo}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              className="icon-btn"
              title="Track Collector"
              onClick={() => navigate('track')}
            >
              <MapPin size={18} />
            </button>

            <button
              type="button"
              className="icon-btn"
              title="Notifications"
              onClick={() => setNotifOpen((v) => !v)}
            >
              <Bell size={18} />
              {pendingVerification && <span className="badge-dot" />}
            </button>

            <button type="button" className="icon-btn" title="Share e-TRASH" onClick={handleShare}>
              <Share2 size={18} />
            </button>
          </div>

          {notifOpen && (
            <div className="popover-menu">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.75rem',
                }}
              >
                <strong style={{ fontSize: '0.92rem' }}>Notifications</strong>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  <X size={16} />
                </button>
              </div>

              <div style={{ display: 'grid', gap: '0.6rem' }}>
                <div
                  style={{
                    padding: '0.75rem',
                    borderRadius: 10,
                    background: pendingVerification ? 'var(--primary-soft)' : 'var(--surface-muted)',
                    border: `1px solid ${pendingVerification ? 'var(--primary-border)' : 'var(--border)'}`,
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                    {collectionStatus.verifiedByUser
                      ? 'Pickup Verified Today'
                      : pendingVerification
                        ? 'Action Required: Verify Pickup'
                        : 'Scheduled Morning Pickup'}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {collectionStatus.verifiedByUser
                      ? `Two-way verification completed for House ${user.houseNo}.`
                      : pendingVerification
                        ? `Collector visited House ${user.houseNo} at ${collectionStatus.collectorTime}.`
                        : `Waiting for Ward ${user.wardNo} collector visit.`}
                  </div>
                  {pendingVerification && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ marginTop: '0.55rem' }}
                      onClick={() => {
                        verifyTodayCollection();
                        setNotifOpen(false);
                      }}
                    >
                      <CheckCircle2 size={14} />
                      Verify Now
                    </button>
                  )}
                </div>

                {openComplaintsCount > 0 && (
                  <div
                    style={{
                      padding: '0.75rem',
                      borderRadius: 10,
                      background: 'var(--amber-soft)',
                      border: '1px solid #fde68a',
                      fontSize: '0.84rem',
                    }}
                  >
                    <strong>{openComplaintsCount} Open Complaint(s)</strong>
                    <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                      Track status or mark resolved in Complaints.
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </header>

        <main className="page-content">
          {activeTab === 'home' && <HomeView onNavigate={navigate} />}
          {activeTab === 'track' && <TrackView />}
          {activeTab === 'complaint' && <ActionFormView key="complaint" type="complaint" />}
          {activeTab === 'closure' && <ActionFormView key="closure" type="closure" />}
          {activeTab === 'feedback' && <ActionFormView key="feedback" type="feedback" />}
          {activeTab === 'profile' && <ProfileView />}
          {activeTab === 'about' && <AboutView />}
        </main>
      </div>
    </div>
  );
}
