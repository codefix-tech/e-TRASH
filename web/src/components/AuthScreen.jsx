import React, { useMemo, useState } from 'react';
import {
  ArrowRight, CheckCircle2, Eye, EyeOff, Lock,
  MapPin, Phone, QrCode, Settings2 as AdminIcon,
  ShieldCheck, Sparkles, Upload, User, Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import {
  fileToDataUrl,
  generateHousesForWard,
  loginAdmin,
  loginUser,
  registerUser,
  translateFirebaseError,
} from '../services/etrashService';

const WARDS = ['1','2','3','4','5','6','7','8','9','10'];

const FEATURES = [
  { icon: CheckCircle2, label: 'Two-way garbage collection verification' },
  { icon: MapPin,       label: 'Live collector tracking on Dehradun map' },
  { icon: ShieldCheck,  label: 'Tracked complaints & closure notices' },
  { icon: QrCode,       label: 'Unique house QR pass for offline use' },
];

const STATS = [
  { value: '10+', label: 'Wards' },
  { value: '24/7', label: 'Real-time' },
  { value: '100%', label: 'Transparent' },
];

export default function AuthScreen() {
  const { setUser, showToast } = useAuth();

  // 'user' | 'admin'
  const [tab, setTab]           = useState('user');
  const [isSignup, setIsSignup] = useState(false);
  const [busy, setBusy]         = useState(false);
  const [error, setError]       = useState('');
  const [showPass, setShowPass] = useState(false);
  // signals "already registered" so we show Switch-to-signin prompt
  const [alreadyExists, setAlreadyExists] = useState(false);

  // Form fields
  const [name, setName]       = useState('');
  const [mobile, setMobile]   = useState('');
  const [password, setPassword] = useState('');
  const [wardNo, setWardNo]   = useState('1');
  const [houseNo, setHouseNo] = useState('101');
  const [avatarFile, setAvatarFile]       = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');

  const houses = useMemo(() => generateHousesForWard(wardNo), [wardNo]);

  const reset = () => {
    setError(''); setAlreadyExists(false); setName(''); setMobile('');
    setPassword(''); setWardNo('1'); setHouseNo('101');
    setAvatarFile(null); setAvatarPreview('');
  };

  const handleTabChange = (t) => { setTab(t); setIsSignup(false); reset(); };
  const handleWardChange = (w) => { setWardNo(w); setHouseNo(generateHousesForWard(w)[0]); };
  const handleAvatarChange = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    setAvatarFile(f); setAvatarPreview(await fileToDataUrl(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setAlreadyExists(false);
    if (!mobile.trim() || !password.trim() || (isSignup && !name.trim())) {
      setError('Please fill in all required fields.'); return;
    }
    setBusy(true);
    try {
      if (tab === 'admin') {
        const admin = await loginAdmin({ mobile, password });
        setUser(admin);
        showToast(`Welcome, Admin ${admin.name}! 🛡️`, 'success');
      } else if (isSignup) {
        const created = await registerUser({ name, mobile, password, wardNo, houseNo, avatarFile });
        setUser(created);
        showToast(`Account created! Welcome, ${created.name}!`, 'success');
      } else {
        const u = await loginUser({ mobile, password });
        setUser(u);
        showToast(`Welcome back, ${u.name}! 🎉`, 'success');
      }
    } catch (err) {
      const msg = translateFirebaseError(err);
      if (err?.code === 'auth/email-already-in-use') { setAlreadyExists(true); }
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      {/* ── LEFT PANEL ─────────────────────────── */}
      <div className="auth-hero brand-gradient">
        <div className="auth-blob auth-blob-1" />
        <div className="auth-blob auth-blob-2" />
        <div className="auth-hero-inner">
          <div className="auth-brand-row">
            <div className="auth-logo-box">
              <img src="/assets/logo.png" alt="e-TRASH" />
            </div>
            <div>
              <h1 className="auth-title">e-TRASH</h1>
              <p className="auth-subtitle">Smart Municipal Waste Management · Dehradun</p>
            </div>
          </div>

          <p className="auth-tagline">
            Dehradun's digital bridge between residents and municipal collectors —
            track, verify, and report household waste pickup in real time.
          </p>

          <div className="auth-features">
            {FEATURES.map(({ icon: Icon, label }) => (
              <div key={label} className="auth-feature-item">
                <div className="auth-feature-icon"><Icon size={16} /></div>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <div className="auth-stats">
            {STATS.map(({ value, label }) => (
              <div key={label} className="auth-stat">
                <div className="auth-stat-value">{value}</div>
                <div className="auth-stat-label">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL ────────────────────────── */}
      <div className="auth-panel">
        <div className="auth-card">

          {/* Role tabs */}
          <div className="role-tabs">
            <button
              type="button"
              className={`role-tab ${tab === 'user' ? 'active' : ''}`}
              onClick={() => handleTabChange('user')}
            >
              <User size={15} /> Resident
            </button>
            <button
              type="button"
              className={`role-tab role-tab-admin ${tab === 'admin' ? 'active' : ''}`}
              onClick={() => handleTabChange('admin')}
            >
              <AdminIcon size={15} /> Admin
            </button>
          </div>

          {/* Admin notice */}
          {tab === 'admin' && (
            <div className="auth-admin-notice">
              <ShieldCheck size={15} />
              <span>Admin access only. Your account must have admin privileges in Firebase.</span>
            </div>
          )}

          {/* Heading */}
          <div className="auth-form-header">
            <h2>
              {tab === 'admin'
                ? 'Admin Sign In'
                : isSignup ? 'Create Resident Account' : 'Resident Sign In'}
            </h2>
            <p>
              {tab === 'admin'
                ? 'Sign in with your admin mobile number & password.'
                : isSignup
                  ? 'Register your ward & house to manage waste pickup.'
                  : 'Sign in with your registered mobile number.'}
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="auth-error">
              <span>⚠</span>
              <div>
                <div>{error}</div>
                {alreadyExists && (
                  <button
                    type="button"
                    className="auth-error-link"
                    onClick={() => { setIsSignup(false); setError(''); setAlreadyExists(false); }}
                  >
                    → Switch to Sign In
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="auth-form">

            {/* Avatar + name (signup only) */}
            {tab === 'user' && isSignup && (
              <>
                <div className="auth-avatar-row">
                  <Avatar src={avatarPreview} name={name || 'New User'} size={62} />
                  <div>
                    <label className="btn btn-outline btn-sm auth-upload-btn">
                      <Upload size={13} /> Upload Photo
                      <input type="file" accept="image/*" hidden onChange={handleAvatarChange} />
                    </label>
                    <p className="auth-upload-hint">JPG, PNG up to 5 MB</p>
                  </div>
                </div>

                <div className="field">
                  <label><User size={13} /> Full Name</label>
                  <input type="text" placeholder="e.g. Rahul Sharma" value={name}
                    onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </div>

                <div className="field-row">
                  <div className="field">
                    <label><MapPin size={13} /> Ward No</label>
                    <select value={wardNo} onChange={(e) => handleWardChange(e.target.value)}>
                      {WARDS.map((w) => <option key={w} value={w}>Ward {w}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>🏠 House No</label>
                    <select value={houseNo} onChange={(e) => setHouseNo(e.target.value)}>
                      {houses.map((h) => <option key={h} value={h}>House {h}</option>)}
                    </select>
                  </div>
                </div>
              </>
            )}

            {/* Mobile */}
            <div className="field">
              <label><Phone size={13} /> Mobile Number</label>
              <div className="input-prefix-wrap">
                <span className="input-prefix">🇮🇳 +91</span>
                <input
                  type="tel"
                  placeholder="10-digit number"
                  value={mobile}
                  maxLength={10}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  autoComplete="tel"
                  style={{ paddingLeft: '4.5rem' }}
                />
              </div>
            </div>

            {/* Password */}
            <div className="field">
              <label><Lock size={13} /> Password</label>
              <div className="input-eye-wrap">
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder={isSignup ? 'Create a strong password' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                />
                <button type="button" className="input-eye-btn" tabIndex={-1}
                  onClick={() => setShowPass((v) => !v)}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full auth-submit-btn" disabled={busy}>
              {busy ? (
                <span className="auth-spinner" />
              ) : tab === 'admin' ? (
                <><AdminIcon size={16} /> Sign In as Admin</>
              ) : isSignup ? (
                <><Sparkles size={16} /> Create Account</>
              ) : (
                <>Sign In <ArrowRight size={17} /></>
              )}
            </button>
          </form>

          {/* Switch login ↔ register (user only) */}
          {tab === 'user' && (
            <div className="auth-switch-link">
              {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button type="button"
                onClick={() => { setIsSignup((v) => !v); setError(''); setAlreadyExists(false); setPassword(''); }}>
                {isSignup ? 'Sign In' : 'Register Now'}
              </button>
            </div>
          )}

          {/* Admin hint */}
          {tab === 'admin' && (
            <div className="auth-admin-hint">
              <Users size={13} />
              To create an admin account, set <code>role: "admin"</code> for a user in Firebase Console → Realtime Database → Users.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
