import React, { useState } from 'react';
import {
  CalendarOff,
  CheckCircle2,
  FileWarning,
  MessageSquareText,
  Star,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteClosure,
  deleteComplaint,
  submitClosure,
  submitComplaint,
  submitFeedback,
  updateComplaintStatus,
} from '../services/etrashService';

const COMPLAINT_CATEGORIES = [
  'Missed Pickup',
  'Overflowing Bin',
  'Irregular Timing',
  'Waste Segregation Issue',
  'Other',
];

const FEEDBACK_TAGS = ['Punctuality', 'Cleanliness', 'Collector Behavior', 'App Experience'];

export default function ActionFormView({ type }) {
  const { user, activity, refreshActivity, showToast } = useAuth();

  const [category, setCategory] = useState(COMPLAINT_CATEGORIES[0]);
  const [priority, setPriority] = useState('Normal');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState(['Punctuality']);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const handleDateChange = (nextFrom, nextTo) => {
    setFromDate(nextFrom);
    setToDate(nextTo);
    if (nextFrom && nextTo) {
      setText(`House ${user.houseNo} will be closed from ${nextFrom} to ${nextTo}.`);
    }
  };

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) {
      showToast('Please enter details before submitting.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (type === 'complaint') {
        await submitComplaint({
          houseNo: user.houseNo,
          category,
          priority,
          details: text,
        });
        await refreshActivity();
        setText('');
        setModalOpen(true);
      } else if (type === 'closure') {
        await submitClosure({
          houseNo: user.houseNo,
          fromDate,
          toDate,
          details: text,
        });
        await refreshActivity();
        setText('');
        setFromDate('');
        setToDate('');
        showToast('House closure notification sent!', 'success');
      } else {
        await submitFeedback({
          uid: user.uid,
          rating,
          tags: selectedTags,
          details: text,
        });
        await refreshActivity();
        setText('');
        showToast('Feedback submitted. Thank you!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveComplaint = async (id) => {
    await updateComplaintStatus({ houseNo: user.houseNo, id, status: 'Resolved' });
    await refreshActivity();
    showToast('Complaint marked as resolved.', 'success');
  };

  const handleDeleteComplaint = async (id) => {
    await deleteComplaint({ houseNo: user.houseNo, id });
    await refreshActivity();
    showToast('Complaint removed.');
  };

  const handleDeleteClosure = async (id) => {
    await deleteClosure({ houseNo: user.houseNo, id });
    await refreshActivity();
    showToast('Closure notice cancelled.');
  };

  const headerInfo = {
    complaint: {
      title: 'Complaints & Issue Tracker',
      subtitle: `Report missed pickups or sanitation issues for House ${user.houseNo} (Ward ${user.wardNo}).`,
      icon: FileWarning,
      label: 'Complaint Details',
      placeholder: 'Describe the issue (e.g., Missed morning pickup on main street)...',
    },
    closure: {
      title: 'Notify House Closure',
      subtitle: `Let your Ward ${user.wardNo} collector know in advance when House ${user.houseNo} is closed.`,
      icon: CalendarOff,
      label: 'Closure Information',
      placeholder: 'Reason or instructions (e.g., Out of station from 28 Nov to 03 Dec)...',
    },
    feedback: {
      title: 'Service Feedback',
      subtitle: 'Rate daily garbage collection and share suggestions with the municipal team.',
      icon: MessageSquareText,
      label: 'Your Feedback',
      placeholder: 'Share what is working well or what can be improved...',
    },
  }[type];

  const Icon = headerInfo.icon;
  const records =
    type === 'complaint'
      ? activity.complaints
      : type === 'closure'
        ? activity.closures
        : activity.feedbacks;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div>
        <h2 style={{ margin: 0 }}>{headerInfo.title}</h2>
        <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {headerInfo.subtitle}
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.25rem',
          alignItems: 'start',
        }}
      >
        <form className="card" onSubmit={handleSubmit}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Icon size={18} color="var(--primary)" />
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>New Submission</h3>
          </div>

          {type === 'complaint' && (
            <div className="field-row">
              <div className="field">
                <label>Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option value="Normal">Normal</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>
          )}

          {type === 'closure' && (
            <div className="field-row">
              <div className="field">
                <label>From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => handleDateChange(e.target.value, toDate)}
                />
              </div>
              <div className="field">
                <label>To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => handleDateChange(fromDate, e.target.value)}
                />
              </div>
            </div>
          )}

          {type === 'feedback' && (
            <>
              <div className="field">
                <label>Rating</label>
                <div className="star-row">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`star-btn ${n <= rating ? 'filled' : ''}`}
                      onClick={() => setRating(n)}
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star size={22} fill={n <= rating ? '#f59e0b' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Highlights</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {FEEDBACK_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={`btn btn-sm ${selectedTags.includes(tag) ? 'btn-soft' : 'btn-outline'}`}
                      onClick={() => toggleTag(tag)}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="field">
            <label>{headerInfo.label}</label>
            <textarea
              rows={4}
              placeholder={headerInfo.placeholder}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit'}
          </button>
        </form>

        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.9rem',
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
              {type === 'complaint'
                ? 'Your Complaints'
                : type === 'closure'
                  ? 'Scheduled Closures'
                  : 'Submitted Feedback'}
            </h3>
            <span className="pill pill-slate">{records.length} total</span>
          </div>

          {records.length === 0 ? (
            <div
              style={{
                padding: '2rem 1rem',
                textAlign: 'center',
                color: 'var(--text-muted)',
                background: 'var(--surface-muted)',
                borderRadius: 12,
                fontSize: '0.9rem',
              }}
            >
              No submissions yet. Use the form to add one.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {records.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '0.9rem',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-muted)',
                  }}
                >
                  {type === 'complaint' && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.4rem',
                        marginBottom: '0.45rem',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                        <span className="pill pill-slate">{item.category || 'General'}</span>
                        {item.priority === 'Urgent' && <span className="pill pill-red">Urgent</span>}
                      </div>
                      <span
                        className={`pill ${
                          item.status === 'Resolved'
                            ? 'pill-green'
                            : item.status === 'Vehicle Assigned'
                              ? 'pill-amber'
                              : 'pill-red'
                        }`}
                      >
                        {item.status || 'Registered'}
                      </span>
                    </div>
                  )}

                  {type === 'feedback' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.4rem' }}>
                      {Array.from({ length: item.rating || 5 }).map((_, i) => (
                        <Star key={i} size={14} color="#f59e0b" fill="#f59e0b" />
                      ))}
                      {(item.tags || []).map((t) => (
                        <span key={t} className="pill pill-green" style={{ marginLeft: 4 }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={{ fontSize: '0.92rem', color: 'var(--text)', lineHeight: 1.5 }}>
                    {item.details}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: '0.6rem',
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span>{item.createdAt}</span>

                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      {type === 'complaint' && item.status !== 'Resolved' && (
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => handleResolveComplaint(item.id)}
                        >
                          <CheckCircle2 size={13} />
                          Mark Resolved
                        </button>
                      )}
                      {(type === 'complaint' || type === 'closure') && (
                        <button
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          onClick={() =>
                            type === 'complaint'
                              ? handleDeleteComplaint(item.id)
                              : handleDeleteClosure(item.id)
                          }
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
              <CheckCircle2 size={24} color="var(--primary)" />
              <h3 style={{ margin: 0 }}>Complaint Registered</h3>
            </div>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              We deeply regret the inconvenience caused. Your complaint is now listed under{' '}
              <strong>Your Complaints</strong> and our team will assign a collector shortly.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => setModalOpen(false)}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
