import React, { useEffect, useState } from 'react';
import {
  CalendarOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileWarning,
  Info,
  MapPin,
  QrCode,
  Truck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';

const SLIDES = [
  { src: '/assets/banner2.jpg', caption: 'Swachh Survekshan — Clean City Initiative' },
  { src: '/assets/com.jpg', caption: 'Report Missed Pickups Anytime' },
  { src: '/assets/aarogya_setu.jpg', caption: 'Community Health & Hygiene Awareness' },
];

export default function HomeView({ onNavigate }) {
  const { user, collectionStatus, verifyTodayCollection, activity } = useAuth();
  const [slideIdx, setSlideIdx] = useState(0);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleVerify = async () => {
    setVerifying(true);
    try {
      await verifyTodayCollection();
    } finally {
      setVerifying(false);
    }
  };

  const downloadQrSvg = () => {
    const svg = document.getElementById('home-house-qr');
    if (!svg) return;
    const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `e-TRASH-House-${user.houseNo}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openComplaints = activity.complaints.filter((c) => c.status !== 'Resolved').length;

  return (
    <div style={{ display: 'grid', gap: '1.35rem' }}>
      {/* KPI Summary Row */}
      <div className="kpi-grid">
        <div className="kpi-card" onClick={() => (collectionStatus.markedByCollector && !collectionStatus.verifiedByUser ? handleVerify() : null)}>
          <div className="kpi-top">
            <span>Today’s Pickup</span>
            <div className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
              {collectionStatus.verifiedByUser ? <CheckCircle2 size={18} /> : <Clock size={18} />}
            </div>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.2rem' }}>
            {collectionStatus.verifiedByUser
              ? 'Verified'
              : collectionStatus.markedByCollector
                ? 'Awaiting You'
                : 'Scheduled'}
          </div>
          <span className={`pill ${collectionStatus.verifiedByUser ? 'pill-green' : 'pill-amber'}`}>
            {collectionStatus.verifiedByUser
              ? 'Two-way check complete'
              : collectionStatus.markedByCollector
                ? `Visited at ${collectionStatus.collectorTime || 'today'}`
                : `House ${user.houseNo}`}
          </span>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('complaint')}>
          <div className="kpi-top">
            <span>Open Complaints</span>
            <div className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
              <FileWarning size={18} />
            </div>
          </div>
          <div className="kpi-value">{openComplaints}</div>
          <span className="pill pill-slate">Click to file or track</span>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('closure')}>
          <div className="kpi-top">
            <span>House Closures</span>
            <div className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
              <CalendarOff size={18} />
            </div>
          </div>
          <div className="kpi-value">{activity.closures.length}</div>
          <span className="pill pill-slate">Advance notices</span>
        </div>

        <div className="kpi-card" onClick={() => onNavigate('track')}>
          <div className="kpi-top">
            <span>City Collection</span>
            <div className="kpi-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
              <Truck size={18} />
            </div>
          </div>
          <div className="kpi-value">170 / 220 t</div>
          <span className="pill pill-green">77% collected today</span>
        </div>
      </div>

      {/* Hero Showcase + Carousel */}
      <div className="hero-showcase">
        <div className="hero-showcase-copy brand-gradient">
          <div>
            <span
              style={{
                display: 'inline-block',
                padding: '0.25rem 0.65rem',
                background: 'rgba(255,255,255,0.18)',
                borderRadius: 999,
                fontSize: '0.76rem',
                fontWeight: 600,
                marginBottom: '0.85rem',
              }}
            >
              Ward {user.wardNo} · House {user.houseNo}
            </span>
            <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.6rem', lineHeight: 1.25 }}>
              “Don’t trash our future, Recycle.”
            </h2>
            <p style={{ margin: 0, opacity: 0.92, fontSize: '0.92rem', lineHeight: 1.55 }}>
              Verify daily doorstep garbage pickup, monitor live vehicle arrivals, and keep your
              neighborhood clean.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button
              type="button"
              className="btn"
              style={{ background: '#fff', color: 'var(--primary-deep)' }}
              onClick={() => onNavigate('track')}
            >
              <MapPin size={16} />
              Track Collector
            </button>
            <button
              type="button"
              className="btn"
              style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}
              onClick={() => onNavigate('complaint')}
            >
              <FileWarning size={16} />
              File Complaint
            </button>
          </div>
        </div>

        <div className="hero-showcase-media">
          <img src={SLIDES[slideIdx].src} alt={SLIDES[slideIdx].caption} />
          <button
            type="button"
            className="carousel-nav prev"
            aria-label="Previous slide"
            onClick={() => setSlideIdx((i) => (i - 1 + SLIDES.length) % SLIDES.length)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="carousel-nav next"
            aria-label="Next slide"
            onClick={() => setSlideIdx((i) => (i + 1) % SLIDES.length)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Two-way Verification + House QR Pass */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1rem',
        }}
      >
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Two-Way Pickup Verification</h3>
              <span className={`pill ${collectionStatus.verifiedByUser ? 'pill-green' : 'pill-amber'}`}>
                {collectionStatus.verifiedByUser ? 'Completed' : 'Pending'}
              </span>
            </div>
            <p style={{ margin: '0 0 1rem', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.55 }}>
              {collectionStatus.verifiedByUser
                ? `Pickup for House ${user.houseNo} has been confirmed by both collector and resident today.`
                : collectionStatus.markedByCollector
                  ? `Collector marked House ${user.houseNo} as visited (${collectionStatus.collectorTime || 'today'}). Confirm below to complete verification.`
                  : `Your Ward ${user.wardNo} collector hasn’t marked House ${user.houseNo} yet today.`}
            </p>
          </div>
          {collectionStatus.markedByCollector && !collectionStatus.verifiedByUser ? (
            <button type="button" className="btn btn-primary" disabled={verifying} onClick={handleVerify}>
              <CheckCircle2 size={17} />
              {verifying ? 'Verifying...' : 'Confirm Garbage Picked Up'}
            </button>
          ) : (
            <button type="button" className="btn btn-soft" onClick={() => onNavigate('track')}>
              <MapPin size={16} />
              View Collector Location
            </button>
          )}
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.15rem' }}>
          <div style={{ padding: '0.6rem', background: '#fff', border: '1px solid var(--border)', borderRadius: 14 }}>
            <QRCodeSVG
              id="home-house-qr"
              value={JSON.stringify({ app: 'e-TRASH', uid: user.uid, wardNo: user.wardNo, houseNo: user.houseNo })}
              size={92}
            />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.98rem' }}>
              <QrCode size={16} color="var(--primary)" />
              Digital House QR Pass
            </div>
            <p style={{ margin: '0.35rem 0 0.75rem', fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
              House <strong>{user.houseNo}</strong> · Ward <strong>{user.wardNo}</strong>. Scan fallback for collectors.
            </p>
            <button type="button" className="btn btn-outline btn-sm" onClick={downloadQrSvg}>
              <Download size={14} />
              Download QR
            </button>
          </div>
        </div>
      </div>

      {/* Stats + Awareness Video */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1rem',
        }}
      >
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Municipal Daily Progress</h3>
              <span style={{ fontWeight: 800, color: 'var(--primary-dark)' }}>77%</span>
            </div>
            <p style={{ margin: '0.3rem 0 0.75rem', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Today’s Collection stats: <strong>170 / 220 tons</strong> processed across city wards.
            </p>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: '77%' }} />
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <a
              href="https://www.mohfw.gov.in"
              target="_blank"
              rel="noreferrer"
              className="btn btn-soft"
              style={{ flex: 1 }}
            >
              COVID-19 & Health Updates
              <ExternalLink size={15} />
            </a>
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('about')}>
              <Info size={15} />
              About Us
            </button>
          </div>
        </div>

        <div className="card" style={{ padding: '0.85rem' }}>
          <div className="youtube-box">
            <iframe
              src="https://www.youtube.com/embed/VnGaRYZhQg4"
              title="e-TRASH Waste Segregation Awareness"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </div>
  );
}
