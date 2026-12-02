import React, { useEffect, useState } from 'react';
import { Navbar } from '../components/Navbar';
import api from '../api/axios';

const STATUS_OPTIONS = [
  { value: 'bookmarked', label: '📌 Bookmarked' },
  { value: 'applied', label: '📤 Applied' },
  { value: 'oa', label: '📝 OA Received' },
  { value: 'interview', label: '🎤 Interview' },
  { value: 'offer', label: '🎉 Offer' },
  { value: 'rejected', label: '❌ Rejected' },
  { value: 'withdrawn', label: '🚫 Withdrawn' },
];

const STATUS_STYLES = {
  bookmarked: 'status-bookmarked',
  applied: 'status-applied',
  oa: 'status-oa',
  interview: 'status-interview',
  offer: 'status-offer',
  rejected: 'status-rejected',
  withdrawn: 'status-withdrawn',
};

const EMPTY_FORM = { companyName: '', role: '', status: 'applied', jobUrl: '', appliedDate: '', notes: '' };

export const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const fetchApps = async () => {
    try {
      setLoading(true);
      const url = filterStatus ? `/applications?status=${filterStatus}` : '/applications';
      const res = await api.get(url);
      setApplications(res.data.applications || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchApps(); }, [filterStatus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.companyName || !form.role) { setError('Company name and role are required.'); return; }
    setSubmitting(true); setError('');
    try {
      await api.post('/applications', {
        company_name: form.companyName,
        role: form.role,
        status: form.status,
        job_url: form.jobUrl || null,
        applied_date: form.appliedDate || null,
        notes: form.notes || null,
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      fetchApps();
      showToast('✅ Application added!');
    } catch (e) {
      setError(e.response?.data?.message || 'Error adding application');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.patch(`/applications/${id}`, { status: newStatus });
      setApplications(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
      showToast('Status updated');
    } catch (e) {
      showToast('❌ Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await api.delete(`/applications/${id}`);
      setApplications(prev => prev.filter(a => a.id !== id));
      showToast('🗑 Application deleted');
    } catch (e) {
      showToast('❌ Failed to delete');
    }
  };

  const countFor = (s) => applications.filter(a => a.status === s).length;

  return (
    <div className="page-wrap">
      <div className="bg-mesh" />
      <Navbar />

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: '1.5rem', right: '1.5rem', zIndex: 999,
          background: 'var(--bg-card)', border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-sm)', padding: '0.75rem 1.25rem',
          fontSize: '0.9rem', fontWeight: 600, boxShadow: 'var(--shadow-md)',
          animation: 'fadeIn 0.3s ease',
        }}>
          {toast}
        </div>
      )}

      <main className="container" style={{ padding: '2.5rem 2rem', position: 'relative', zIndex: 1 }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '0.3rem' }}>
              Application Tracker 💼
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {applications.length} application{applications.length !== 1 ? 's' : ''} in your pipeline
            </p>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="btn btn-primary">
            {showForm ? '✕ Close' : '+ Add Application'}
          </button>
        </div>

        {/* Pipeline overview pills */}
        {applications.length > 0 && (
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
            {STATUS_OPTIONS.map(({ value, label }) => {
              const count = countFor(value);
              if (count === 0) return null;
              return (
                <button key={value}
                  onClick={() => setFilterStatus(filterStatus === value ? '' : value)}
                  className={`badge ${STATUS_STYLES[value]}`}
                  style={{
                    cursor: 'pointer', border: '1px solid',
                    padding: '0.35rem 0.75rem', fontSize: '0.78rem',
                    outline: filterStatus === value ? '2px solid var(--primary)' : 'none',
                    outlineOffset: '2px',
                  }}>
                  {label} · {count}
                </button>
              );
            })}
            {filterStatus && (
              <button onClick={() => setFilterStatus('')} className="btn btn-ghost btn-xs">
                Clear filter ✕
              </button>
            )}
          </div>
        )}

        {/* Add Form */}
        {showForm && (
          <div className="card animate-fadein" style={{ marginBottom: '2rem', borderColor: 'var(--border-focus)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>
              New Job Application
            </h3>

            {error && <div className="alert alert-danger"><span>⚠</span> {error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-row form-row-2">
                <div className="form-group">
                  <label className="form-label">Company Name *</label>
                  <input className="form-input" placeholder="Google, Microsoft, Swiggy..."
                    value={form.companyName} onChange={e => setForm({ ...form, companyName: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <input className="form-input" placeholder="SDE-1, Backend Intern..."
                    value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                    {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Applied Date</label>
                  <input type="date" className="form-input" value={form.appliedDate} onChange={e => setForm({ ...form, appliedDate: e.target.value })} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Job Posting URL</label>
                  <input type="url" className="form-input" placeholder="https://careers.example.com/..."
                    value={form.jobUrl} onChange={e => setForm({ ...form, jobUrl: e.target.value })} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Notes</label>
                  <textarea rows={2} className="form-input" placeholder="Referral, job ID, tech stack, interview round notes..."
                    value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary btn-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                  {submitting ? 'Saving...' : 'Save Application'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filter bar */}
        <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          <button onClick={() => setFilterStatus('')}
            className={`btn btn-sm ${filterStatus === '' ? 'btn-primary' : 'btn-secondary'}`}>
            All ({applications.length})
          </button>
          {STATUS_OPTIONS.map(({ value, label }) => (
            <button key={value} onClick={() => setFilterStatus(value)}
              className={`btn btn-sm ${filterStatus === value ? 'btn-primary' : 'btn-secondary'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <div className="spinner" />
          </div>
        ) : applications.length === 0 ? (
          <div className="card empty-state">
            <span className="empty-icon">💼</span>
            <h3>No applications yet</h3>
            <p>Start tracking your placement journey. Add your first application!</p>
            <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
              + Add First Application
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }} className="animate-fadein">
            {applications.map(app => (
              <div key={app.id} className="card" style={{ padding: '1.1rem 1.35rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                      <h3 style={{ fontWeight: 800, fontSize: '1.05rem' }}>{app.company_name}</h3>
                      <span className="badge badge-primary" style={{ fontSize: '0.72rem' }}>{app.role}</span>
                      <span className={`badge ${STATUS_STYLES[app.status]}`} style={{ fontSize: '0.68rem' }}>
                        {STATUS_OPTIONS.find(o => o.value === app.status)?.label || app.status}
                      </span>
                    </div>

                    {app.applied_date && (
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                        📅 Applied: {new Date(app.applied_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    )}

                    {app.notes && (
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.3rem', lineHeight: 1.5 }}>
                        {app.notes}
                      </p>
                    )}

                    {app.job_url && (
                      <a href={app.job_url} target="_blank" rel="noreferrer"
                        style={{ fontSize: '0.78rem', color: 'var(--info)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.4rem' }}>
                        View JD ↗
                      </a>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexShrink: 0 }}>
                    <select className="form-input" value={app.status}
                      onChange={e => handleStatusChange(app.id, e.target.value)}
                      style={{ width: 'auto', padding: '0.4rem 2rem 0.4rem 0.75rem', fontSize: '0.82rem' }}>
                      {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <button onClick={() => handleDelete(app.id)} className="btn btn-danger btn-icon btn-sm"
                      title="Delete application">🗑</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
