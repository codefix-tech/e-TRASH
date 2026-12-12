import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, BarChart3, Bell, CheckCircle2, Clock,
  FileWarning, Home, LogOut, MapPin, MessageSquareText,
  RefreshCw, Search, Shield, Truck, Users, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import {
  adminUpdateComplaintStatus,
  adminMarkCollectionDone,
  fetchAllComplaints,
  fetchAllFeedbacks,
  fetchAllUsers,
  fetchCollectionSummaryToday,
  DEHRADUN_WARDS,
} from '../services/etrashService';

const STATUS_COLORS = {
  'Registered':       { bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' },
  'Vehicle Assigned': { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  'In Progress':      { bg: '#fefce8', color: '#a16207', border: '#fde68a' },
  'Resolved':         { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
};

const ADMIN_NAV = [
  { id: 'dashboard', label: 'Dashboard',   icon: Home },
  { id: 'complaints', label: 'Complaints', icon: FileWarning },
  { id: 'feedback',   label: 'Feedback',   icon: MessageSquareText },
  { id: 'users',      label: 'All Users',  icon: Users },
  { id: 'collection', label: 'Collection', icon: Truck },
];

function KpiCard({ icon: Icon, label, value, sub, color = 'var(--primary)' }) {
  return (
    <div className="kpi-card">
      <div className="kpi-top">
        <span>{label}</span>
        <div className="kpi-icon" style={{ background: `${color}18`, color }}>
          <Icon size={18} />
        </div>
      </div>
      <div className="kpi-value">{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || STATUS_COLORS['Registered'];
  return (
    <span style={{
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      padding: '2px 10px', borderRadius: 20, fontSize: '0.76rem', fontWeight: 600, whiteSpace: 'nowrap',
    }}>
      {status}
    </span>
  );
}

export default function AdminDashboard() {
  const { user, signOut, showToast } = useAuth();
  const [activeTab, setActiveTab]   = useState('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Data
  const [complaints, setComplaints] = useState([]);
  const [feedbacks,  setFeedbacks]  = useState([]);
  const [users,      setUsers]      = useState([]);
  const [collection, setCollection] = useState({ total: 0, verified: 0, pending: 0 });
  const [loading,    setLoading]    = useState(true);

  // Filters
  const [cmpSearch, setCmpSearch]     = useState('');
  const [cmpStatus, setCmpStatus]     = useState('All');
  const [cmpWard,   setCmpWard]       = useState('All');
  const [houseInput, setHouseInput]   = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cmps, fbs, us, col] = await Promise.all([
        fetchAllComplaints(),
        fetchAllFeedbacks(),
        fetchAllUsers(),
        fetchCollectionSummaryToday(),
      ]);
      setComplaints(cmps);
      setFeedbacks(fbs);
      setUsers(us);
      setCollection(col);
    } catch (err) {
      showToast('Failed to load data: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleStatusChange = async (houseNo, id, status) => {
    try {
      await adminUpdateComplaintStatus({ houseNo, id, status });
      setComplaints((prev) =>
        prev.map((c) => (c.id === id && c.houseNo === houseNo ? { ...c, status } : c))
      );
      showToast(`Complaint marked as "${status}"`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkCollection = async () => {
    if (!houseInput.trim()) { showToast('Enter a house number', 'error'); return; }
    try {
      await adminMarkCollectionDone({ houseNo: houseInput.trim() });
      showToast(`Collection marked for House ${houseInput} ✅`, 'success');
      setHouseInput('');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Filtered complaints
  const filteredCmps = complaints.filter((c) => {
    const matchSearch = cmpSearch
      ? String(c.houseNo).includes(cmpSearch) || c.category?.toLowerCase().includes(cmpSearch.toLowerCase()) || c.details?.toLowerCase().includes(cmpSearch.toLowerCase())
      : true;
    const matchStatus = cmpStatus === 'All' || c.status === cmpStatus;
    const matchWard   = cmpWard === 'All' || String(Math.floor(Number(c.houseNo) / 100)) === cmpWard;
    return matchSearch && matchStatus && matchWard;
  });

  const openCount     = complaints.filter((c) => c.status !== 'Resolved').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const avgRating     = feedbacks.length
    ? (feedbacks.reduce((s, f) => s + (Number(f.rating) || 0), 0) / feedbacks.length).toFixed(1)
    : '—';

  const navigate = (tab) => { setActiveTab(tab); setDrawerOpen(false); };

  return (
    <div className="app-shell">
      {drawerOpen && <div className="sidebar-backdrop" onClick={() => setDrawerOpen(false)} />}

      {/* Sidebar */}
      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon"><img src="/assets/logo.png" alt="e-TRASH" /></div>
          <div>
            <div className="font-display" style={{ fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.1 }}>e-TRASH</div>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Admin Panel</div>
          </div>
        </div>

        {/* Admin badge */}
        <div style={{ margin: '0 0.75rem 0.75rem', background: 'linear-gradient(135deg,#064e3b,#059669)', borderRadius: 12, padding: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Avatar src={user.avatarUrl} name={user.name} size={40} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
            <div style={{ fontSize: '0.72rem', color: '#a7f3d0', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Shield size={11} /> Administrator
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Admin Menu</div>
          {ADMIN_NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button"
              className={`nav-item ${activeTab === id ? 'active' : ''}`}
              onClick={() => navigate(id)}>
              <span className="nav-item-left"><Icon size={18} />{label}</span>
              {id === 'complaints' && openCount > 0 && <span className="nav-badge">{openCount}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="nav-item" onClick={signOut} style={{ color: '#f87171' }}>
            <span className="nav-item-left"><LogOut size={18} />Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="main-area">
        <header className="topbar">
          <button className="icon-btn" onClick={() => setDrawerOpen((v) => !v)}>
            <span style={{ fontSize: 20 }}>☰</span>
          </button>
          <div style={{ flex: 1 }}>
            <div className="topbar-title">
              {ADMIN_NAV.find((n) => n.id === activeTab)?.label || 'Dashboard'}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Admin · e-TRASH</div>
          </div>
          <button type="button" className="icon-btn" title="Refresh" onClick={loadData}>
            <RefreshCw size={18} className={loading ? 'spin-icon' : ''} />
          </button>
          <button type="button" className="icon-btn" onClick={signOut} title="Sign Out">
            <LogOut size={18} />
          </button>
        </header>

        <main className="page-content">
          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.9rem' }}>
              <span className="auth-spinner" style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent', width: 16, height: 16 }} />
              Loading data…
            </div>
          )}

          {/* ── DASHBOARD ─────────────────────── */}
          {activeTab === 'dashboard' && (
            <div style={{ display: 'grid', gap: '1.25rem' }}>
              <div className="kpi-grid">
                <KpiCard icon={FileWarning} label="Open Complaints" value={openCount}       sub="Needs attention"           color="#dc2626" />
                <KpiCard icon={CheckCircle2} label="Resolved"       value={resolvedCount}  sub="All time"                  color="var(--primary)" />
                <KpiCard icon={Users}        label="Registered Users" value={users.length} sub="Total residents"           color="#7c3aed" />
                <KpiCard icon={Truck}        label="Collections Today" value={collection.total} sub={`${collection.verified} verified`} color="#0891b2" />
              </div>

              {/* Ward overview */}
              <div className="card">
                <div className="card-title"><MapPin size={16} /> Dehradun Ward Overview</div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="admin-table">
                    <thead>
                      <tr><th>Ward</th><th>Area</th><th>Collector</th><th>Mobile</th><th>Open Complaints</th></tr>
                    </thead>
                    <tbody>
                      {Object.entries(DEHRADUN_WARDS).map(([w, info]) => {
                        const wardOpen = complaints.filter(
                          (c) => String(Math.floor(Number(c.houseNo) / 100)) === w && c.status !== 'Resolved'
                        ).length;
                        return (
                          <tr key={w}>
                            <td><strong>Ward {w}</strong></td>
                            <td>{info.area}</td>
                            <td>{info.Name}</td>
                            <td>{info.Mobile}</td>
                            <td>
                              {wardOpen > 0
                                ? <span style={{ color: '#dc2626', fontWeight: 700 }}>{wardOpen} open</span>
                                : <span style={{ color: 'var(--primary)' }}>✓ Clear</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Recent activity */}
              <div className="card">
                <div className="card-title"><Bell size={16} /> Recent Complaints</div>
                {complaints.slice(0, 5).map((c) => (
                  <div key={c.id} className="admin-complaint-row">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>[{c.category}] House {c.houseNo}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.details}</div>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
                {complaints.length === 0 && <div className="empty-state">No complaints yet.</div>}
                <button className="btn btn-soft btn-sm" style={{ marginTop: '0.75rem' }} onClick={() => navigate('complaints')}>
                  View All Complaints →
                </button>
              </div>
            </div>
          )}

          {/* ── COMPLAINTS ────────────────────── */}
          {activeTab === 'complaints' && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {/* Filters */}
              <div className="admin-filters">
                <div className="admin-search-wrap">
                  <Search size={15} className="admin-search-icon" />
                  <input
                    className="admin-search"
                    placeholder="Search by house, category, or keyword…"
                    value={cmpSearch}
                    onChange={(e) => setCmpSearch(e.target.value)}
                  />
                  {cmpSearch && <button className="admin-search-clear" onClick={() => setCmpSearch('')}><X size={13} /></button>}
                </div>
                <select className="admin-filter-select" value={cmpStatus} onChange={(e) => setCmpStatus(e.target.value)}>
                  <option value="All">All Status</option>
                  <option>Registered</option>
                  <option>Vehicle Assigned</option>
                  <option>In Progress</option>
                  <option>Resolved</option>
                </select>
                <select className="admin-filter-select" value={cmpWard} onChange={(e) => setCmpWard(e.target.value)}>
                  <option value="All">All Wards</option>
                  {['1','2','3','4','5','6','7','8','9','10'].map((w) => (
                    <option key={w} value={w}>Ward {w}</option>
                  ))}
                </select>
              </div>

              <div className="card">
                <div className="card-title">
                  <FileWarning size={16} /> Complaints
                  <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 400 }}>
                    {filteredCmps.length} of {complaints.length}
                  </span>
                </div>
                {filteredCmps.length === 0 && <div className="empty-state">No complaints match your filters.</div>}
                <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.5rem' }}>
                  {filteredCmps.map((c) => (
                    <div key={`${c.houseNo}-${c.id}`} className="admin-complaint-card">
                      <div className="admin-complaint-card-top">
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                            House {c.houseNo} · {c.category}
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: 2 }}>
                            {c.createdAt} · Priority: <strong>{c.priority}</strong>
                          </div>
                        </div>
                        <StatusBadge status={c.status} />
                      </div>
                      <p style={{ margin: '0.5rem 0 0.75rem', fontSize: '0.87rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {c.details}
                      </p>
                      {c.status !== 'Resolved' && (
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {['Vehicle Assigned', 'In Progress', 'Resolved'].map((s) => (
                            <button key={s} type="button" className="btn btn-outline btn-sm"
                              onClick={() => handleStatusChange(c.houseNo, c.id, s)}>
                              {s === 'Resolved' ? <CheckCircle2 size={13} /> : <Truck size={13} />}
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                      {c.status === 'Resolved' && (
                        <div style={{ color: 'var(--primary)', fontSize: '0.82rem', fontWeight: 600 }}>
                          ✓ Resolved
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── FEEDBACK ──────────────────────── */}
          {activeTab === 'feedback' && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
                <KpiCard icon={MessageSquareText} label="Total Reviews" value={feedbacks.length} sub="From residents" color="#7c3aed" />
                <KpiCard icon={BarChart3} label="Avg. Rating" value={`${avgRating} ★`} sub="Out of 5.0" color="#d97706" />
              </div>
              <div className="card">
                <div className="card-title"><MessageSquareText size={16} /> All Resident Feedback</div>
                {feedbacks.length === 0 && <div className="empty-state">No feedback submitted yet.</div>}
                <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.5rem' }}>
                  {feedbacks.map((f) => (
                    <div key={f.id} className="admin-feedback-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>UID: {f.uid?.slice(0, 10)}…</div>
                        <div style={{ color: '#d97706', fontWeight: 700, fontSize: '0.95rem' }}>
                          {'★'.repeat(Number(f.rating) || 5)}{'☆'.repeat(5 - (Number(f.rating) || 5))}
                        </div>
                      </div>
                      {f.tags?.length > 0 && (
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', margin: '0.4rem 0' }}>
                          {f.tags.map((t) => (
                            <span key={t} style={{ background: 'var(--primary-soft)', color: 'var(--primary-dark)', borderRadius: 20, padding: '2px 10px', fontSize: '0.76rem', fontWeight: 600 }}>{t}</span>
                          ))}
                        </div>
                      )}
                      <p style={{ margin: '0.3rem 0 0', fontSize: '0.87rem', color: 'var(--text-secondary)' }}>{f.details}</p>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>{f.createdAt}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── USERS ─────────────────────────── */}
          {activeTab === 'users' && (
            <div className="card">
              <div className="card-title"><Users size={16} /> Registered Residents ({users.filter((u) => u.role !== 'admin').length})</div>
              <div style={{ overflowX: 'auto', marginTop: '0.5rem' }}>
                <table className="admin-table">
                  <thead>
                    <tr><th>#</th><th>Name</th><th>Mobile</th><th>Ward</th><th>House</th><th>Role</th></tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => (
                      <tr key={u.uid}>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{i + 1}</td>
                        <td><strong>{u.name}</strong></td>
                        <td>{u.mobile?.replace('@xyz.com','')}</td>
                        <td>Ward {u.wardNo}</td>
                        <td>House {u.houseNo}</td>
                        <td>
                          <span style={{
                            padding: '2px 10px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700,
                            background: u.role === 'admin' ? '#fef3c7' : '#f0fdf4',
                            color: u.role === 'admin' ? '#92400e' : '#15803d',
                          }}>
                            {u.role === 'admin' ? '🛡️ Admin' : '👤 User'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && <tr><td colSpan={6} className="empty-state">No users found.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── COLLECTION ────────────────────── */}
          {activeTab === 'collection' && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
                <KpiCard icon={Truck}       label="Marked Today"  value={collection.total}    sub="Houses visited"    color="var(--primary)" />
                <KpiCard icon={CheckCircle2} label="Verified"     value={collection.verified} sub="Resident confirmed" color="#0891b2" />
                <KpiCard icon={Clock}        label="Pending"      value={collection.pending}  sub="Awaiting resident"  color="#d97706" />
              </div>

              <div className="card">
                <div className="card-title"><Truck size={16} /> Mark Collection Done (Admin)</div>
                <p style={{ margin: '0 0 1rem', fontSize: '0.87rem', color: 'var(--text-muted)' }}>
                  Mark that a collector has visited a specific house today.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                  <div className="field" style={{ flex: 1, minWidth: 160, margin: 0 }}>
                    <label>House Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 101, 205…"
                      value={houseInput}
                      onChange={(e) => setHouseInput(e.target.value)}
                    />
                  </div>
                  <button className="btn btn-primary" onClick={handleMarkCollection}>
                    <CheckCircle2 size={15} /> Mark Done
                  </button>
                </div>
              </div>

              <div className="card">
                <div className="card-title"><AlertCircle size={16} /> How Collection Tracking Works</div>
                <ol style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 2 }}>
                  <li>Collector visits house → marks collection in the Android app or Admin panel here</li>
                  <li>Resident sees "Awaiting Verification" on their dashboard</li>
                  <li>Resident taps "Verify Now" → both sides confirmed ✅</li>
                  <li>Collection data is stored under <code>Collection/{'{dd-mm-yyyy}/{houseNo}'}</code> in Firebase</li>
                </ol>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
