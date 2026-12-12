import React from 'react';
import { CheckCircle2, MapPin, QrCode, ShieldCheck } from 'lucide-react';

const STEPS = [
  {
    icon: CheckCircle2,
    title: 'Two-Way Verification',
    desc: 'Collector marks the house as visited, triggering an instant alert so the resident verifies pickup.',
  },
  {
    icon: ShieldCheck,
    title: 'Authorized Collector Profile',
    desc: 'Residents view the on-duty collector’s name, phone number, and live GPS location for accountability.',
  },
  {
    icon: MapPin,
    title: 'Complaints & Closure Notices',
    desc: 'Report missed collections for vehicle dispatch or notify in advance when your house is closed.',
  },
  {
    icon: QrCode,
    title: 'Unique House QR Fallback',
    desc: 'Every registered house has a downloadable QR pass for seamless offline verification.',
  },
];

export default function AboutView() {
  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div
        className="card brand-gradient"
        style={{
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          gap: '1.15rem',
          flexWrap: 'wrap',
          padding: '1.75rem',
        }}
      >
        <div className="auth-logo-box" style={{ width: 64, height: 64 }}>
          <img src="/assets/logo.png" alt="e-TRASH" />
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.65rem' }}>About e-TRASH</h2>
          <p style={{ margin: '0.25rem 0 0', opacity: 0.92, fontSize: '0.95rem' }}>
            Technical Register And Segregation of Household Waste
          </p>
        </div>
      </div>

      <div className="card" style={{ lineHeight: 1.75, color: 'var(--text-secondary)' }}>
        <p style={{ marginTop: 0 }}>
          Every day, the assigned municipal vehicle collects household waste across city wards. With
          e-TRASH’s two-way verification workflow, collectors mark houses as visited and residents
          confirm collection directly from their dashboard.
        </p>
        <p style={{ marginBottom: 0 }}>
          If garbage is not collected within the scheduled window, residents can file a complaint so
          the nearest vehicle is dispatched. Residents can also schedule advance house closures to
          make route planning faster and more accurate.
        </p>
      </div>

      <div className="kpi-grid">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="card" style={{ display: 'grid', gap: '0.5rem' }}>
              <div className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                <Icon size={18} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>{step.title}</h3>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {step.desc}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
