import React, { useMemo, useState } from 'react';
import { Download, Eye, EyeOff, Pencil, Save, Upload } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import {
  fileToDataUrl,
  generateHousesForWard,
  updateProfile,
} from '../services/etrashService';

const WARDS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

export default function ProfileView() {
  const { user, setUser, showToast } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const [name, setName] = useState(user.name);
  const [wardNo, setWardNo] = useState(user.wardNo);
  const [houseNo, setHouseNo] = useState(user.houseNo);
  const [phoneDisplay, setPhoneDisplay] = useState(user.phoneDisplay);
  const [password, setPassword] = useState(user.password);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user.avatarUrl || '');

  const houses = useMemo(() => generateHousesForWard(wardNo), [wardNo]);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const dataUrl = await fileToDataUrl(file);
    setAvatarPreview(dataUrl);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateProfile({
        uid: user.uid,
        name,
        wardNo,
        houseNo,
        phoneDisplay,
        password,
        avatarFile,
      });
      setUser(updated);
      setAvatarPreview(updated.avatarUrl || '');
      setEditing(false);
      showToast('Profile Updated', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const downloadQr = () => {
    const svg = document.getElementById('profile-house-qr');
    if (!svg) return;
    const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `e-TRASH-House-${user.houseNo}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Avatar src={avatarPreview} name={name || user.name} size={76} />
          <div>
            <h2 style={{ margin: 0 }}>{user.name}</h2>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Ward {user.wardNo} · House {user.houseNo} · {user.phoneDisplay}
            </p>
            {editing && (
              <label className="btn btn-outline btn-sm" style={{ marginTop: '0.55rem' }}>
                <Upload size={14} />
                Change Photo
                <input type="file" accept="image/*" hidden onChange={handleFile} />
              </label>
            )}
          </div>
        </div>

        {!editing && (
          <button type="button" className="btn btn-outline" onClick={() => setEditing(true)}>
            <Pencil size={15} />
            Edit Profile
          </button>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <form className="card" onSubmit={handleSave}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem' }}>Resident Details</h3>
          <div className="field">
            <label>Full Name</label>
            <input type="text" value={name} disabled={!editing} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Ward No</label>
              <select
                value={wardNo}
                disabled={!editing}
                onChange={(e) => {
                  const next = e.target.value;
                  setWardNo(next);
                  setHouseNo(generateHousesForWard(next)[0]);
                }}
              >
                {WARDS.map((w) => (
                  <option key={w} value={w}>
                    Ward {w}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>House No</label>
              <select value={houseNo} disabled={!editing} onChange={(e) => setHouseNo(e.target.value)}>
                {houses.map((h) => (
                  <option key={h} value={h}>
                    House {h}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Mobile Number</label>
            <input
              type="text"
              value={phoneDisplay}
              disabled={!editing}
              onChange={(e) => setPhoneDisplay(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                disabled={!editing}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingRight: '2.5rem' }}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                }}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {editing && (
            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          )}
        </form>

        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem' }}>Unique House QR Code</h3>
          <div
            style={{
              padding: '1rem',
              background: '#fff',
              border: '1px solid var(--border)',
              borderRadius: 16,
            }}
          >
            <QRCodeSVG
              id="profile-house-qr"
              value={JSON.stringify({ app: 'e-TRASH', uid: user.uid, wardNo: user.wardNo, houseNo: user.houseNo })}
              size={180}
            />
          </div>
          <p style={{ margin: '0.85rem 0', color: 'var(--text-muted)', fontSize: '0.85rem', maxWidth: 280 }}>
            Present this QR code to the municipal collector if online two-way verification is temporarily unavailable.
          </p>
          <button type="button" className="btn btn-soft btn-sm" onClick={downloadQr}>
            <Download size={14} />
            Download QR Pass
          </button>
        </div>
      </div>
    </div>
  );
}
