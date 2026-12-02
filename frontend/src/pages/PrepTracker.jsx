import React, { useEffect, useState } from 'react';
import { Navbar } from '../components/Navbar';
import api from '../api/axios';

const CATEGORIES = ['DSA', 'System Design', 'Behavioural', 'Core CS', 'Language', 'Other'];

const CATEGORY_COLORS = {
  'DSA': { bg: 'rgba(99,102,241,0.12)', color: '#818cf8', border: 'rgba(99,102,241,0.25)' },
  'System Design': { bg: 'rgba(168,85,247,0.12)', color: '#c084fc', border: 'rgba(168,85,247,0.25)' },
  'Behavioural': { bg: 'rgba(245,158,11,0.12)', color: '#fbbf24', border: 'rgba(245,158,11,0.25)' },
  'Core CS': { bg: 'rgba(6,182,212,0.12)', color: '#22d3ee', border: 'rgba(6,182,212,0.25)' },
  'Language': { bg: 'rgba(16,185,129,0.12)', color: '#34d399', border: 'rgba(16,185,129,0.25)' },
  'Other': { bg: 'rgba(100,116,139,0.12)', color: '#94a3b8', border: 'rgba(100,116,139,0.25)' },
};

const CONF_COLORS = ['', '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981'];
const CONF_LABELS = ['', 'Very Weak', 'Weak', 'Medium', 'Good', 'Mastered'];

const ConfidenceMeter = ({ level }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
    <div className="conf-bar">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i} className={`conf-dot ${i <= level ? `filled-${level}` : ''}`} />
      ))}
    </div>
    <span style={{ fontSize: '0.72rem', color: CONF_COLORS[level], fontWeight: 600 }}>
      {CONF_LABELS[level]}
    </span>
  </div>
);

const CategoryBadge = ({ cat }) => {
  const style = CATEGORY_COLORS[cat] || CATEGORY_COLORS['Other'];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '0.2rem 0.6rem', borderRadius: '999px',
      fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.03em',
      background: style.bg, color: style.color, border: `1px solid ${style.border}`,
    }}>
      {cat}
    </span>
  );
};

const EMPTY_FORM = { topicName: '', category: 'DSA', confidence: 3, notes: '' };

export const PrepTracker = () => {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState('');
  const [filterDone, setFilterDone] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const fetchTopics = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterCat) params.set('category', filterCat);
      if (filterDone !== '') params.set('is_completed', filterDone);
      const res = await api.get(`/prep-topics${params.toString() ? '?' + params.toString() : ''}`);
      setTopics(res.data.topics || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTopics(); }, [filterCat, filterDone]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.topicName) { setError('Topic name is required.'); return; }
    setSubmitting(true); setError('');
    try {
      await api.post('/prep-topics', {
        topic_name: form.topicName,
        category: form.category,
        confidence_level: parseInt(form.confidence, 10),
        notes: form.notes || null,
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      fetchTopics();
      showToast('✅ Topic added!');
    } catch (e) {
      setError(e.response?.data?.message || 'Error adding topic');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevise = async (id) => {
    try {
      const res = await api.patch(`/prep-topics/${id}/revise`);
      const updated = res.data.topic;
      setTopics(prev => prev.map(t => t.id === id ? { ...t, revision_count: updated.revision_count } : t));
      showToast(`🔄 Revised! Total: ${updated.revision_count}`);
    } catch (e) {
      showToast('❌ Error updating revision count');
    }
  };

  const handleToggleComplete = async (topic) => {
    try {
      await api.patch(`/prep-topics/${topic.id}`, { is_completed: !topic.is_completed });
      setTopics(prev => prev.map(t => t.id === topic.id ? { ...t, is_completed: !t.is_completed } : t));
      showToast(topic.is_completed ? '🔄 Marked incomplete' : '✅ Marked complete!');
    } catch (e) {
      showToast('❌ Error updating topic');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this topic?')) return;
    try {
      await api.delete(`/prep-topics/${id}`);
      setTopics(prev => prev.filter(t => t.id !== id));
      showToast('🗑 Topic deleted');
    } catch (e) {
      showToast('❌ Failed to delete');
    }
  };

  // Stats
  const totalRevisions = topics.reduce((s, t) => s + (t.revision_count || 0), 0);
  const completed = topics.filter(t => t.is_completed).length;
  const avgConf = topics.length
    ? (topics.reduce((s, t) => s + t.confidence_level, 0) / topics.length).toFixed(1)
    : '—';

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '0.3rem' }}>
              Prep Tracker 🧠
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Spaced repetition for interview mastery — rate, revise, repeat.
            </p>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="btn btn-primary">
            {showForm ? '✕ Close' : '+ Add Topic'}
          </button>
        </div>

        {/* Quick Stats */}
        {!loading && topics.length > 0 && (
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
            {[
              { label: 'Total Topics', value: topics.length, icon: '📚', color: '#6366f1' },
              { label: 'Completed', value: completed, icon: '✅', color: '#10b981' },
              { label: 'Avg Confidence', value: `${avgConf}/5`, icon: '📊', color: '#f59e0b' },
              { label: 'Total Revisions', value: totalRevisions, icon: '🔄', color: '#a855f7' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="card stat-card" style={{ flex: 1, minWidth: '150px', padding: '1rem 1.25rem' }}>
                <div className="stat-glow" style={{ background: color }} />
                <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                  {icon} {label}
                </p>
                <p style={{ fontSize: '1.6rem', fontWeight: 800, color }}>{value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Add Form */}
        {showForm && (
          <div className="card animate-fadein" style={{ marginBottom: '2rem', borderColor: 'var(--border-focus)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Add Prep Topic</h3>

            {error && <div className="alert alert-danger"><span>⚠</span> {error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-row form-row-2">
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Topic Name *</label>
                  <input className="form-input" placeholder="e.g. Binary Trees, CAP Theorem, Event Loop..."
                    value={form.topicName} onChange={e => setForm({ ...form, topicName: e.target.value })} autoFocus required />
                </div>

                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Initial Confidence — {CONF_LABELS[form.confidence]} ({form.confidence}/5)
                  </label>
                  <input type="range" min="1" max="5" value={form.confidence}
                    onChange={e => setForm({ ...form, confidence: parseInt(e.target.value) })}
                    style={{ width: '100%', accentColor: CONF_COLORS[form.confidence] }} />
                  <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.5rem' }}>
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} style={{
                        height: '4px', flex: 1, borderRadius: '2px',
                        background: i <= form.confidence ? CONF_COLORS[form.confidence] : 'var(--border)',
                        transition: 'background 0.2s',
                      }} />
                    ))}
                  </div>
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Notes / Key Insight</label>
                  <textarea rows={2} className="form-input"
                    placeholder="Edge cases, time complexity, common traps, links to resources..."
                    value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary btn-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                  {submitting ? 'Saving...' : 'Save Topic'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filters */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <button onClick={() => setFilterCat('')}
            className={`btn btn-sm ${filterCat === '' ? 'btn-primary' : 'btn-secondary'}`}>
            All Categories
          </button>
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setFilterCat(c)}
              className={`btn btn-sm ${filterCat === c ? 'btn-primary' : 'btn-secondary'}`}>
              {c}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <button onClick={() => setFilterDone('')}
            className={`btn btn-sm ${filterDone === '' ? 'btn-primary' : 'btn-secondary'}`}>
            All Status
          </button>
          <button onClick={() => setFilterDone('false')}
            className={`btn btn-sm ${filterDone === 'false' ? 'btn-primary' : 'btn-secondary'}`}>
            🕐 Pending
          </button>
          <button onClick={() => setFilterDone('true')}
            className={`btn btn-sm ${filterDone === 'true' ? 'btn-primary' : 'btn-secondary'}`}>
            ✅ Completed
          </button>
        </div>

        {/* Topics List */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <div className="spinner" />
          </div>
        ) : topics.length === 0 ? (
          <div className="card empty-state">
            <span className="empty-icon">🧠</span>
            <h3>No topics found</h3>
            <p>Start by adding topics you're preparing for your interviews. Track them here!</p>
            <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
              + Add First Topic
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }} className="animate-fadein">
            {topics.map(t => (
              <div key={t.id} className="card" style={{
                padding: '1.1rem 1.35rem',
                opacity: t.is_completed ? 0.65 : 1,
                borderLeft: `3px solid ${CONF_COLORS[t.confidence_level]}`,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                      <h3 style={{
                        fontWeight: 800, fontSize: '1.05rem',
                        textDecoration: t.is_completed ? 'line-through' : 'none',
                        color: t.is_completed ? 'var(--text-secondary)' : 'var(--text-primary)',
                      }}>
                        {t.topic_name}
                      </h3>
                      <CategoryBadge cat={t.category} />
                      {t.is_completed && <span className="badge badge-success" style={{ fontSize: '0.68rem' }}>✓ Completed</span>}
                    </div>

                    <ConfidenceMeter level={t.confidence_level} />

                    {t.notes && (
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.5rem', lineHeight: 1.6 }}>
                        💡 {t.notes}
                      </p>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.6rem' }}>
                      <span style={{
                        fontSize: '0.72rem', color: 'var(--text-muted)',
                        background: 'var(--bg-secondary)', padding: '0.2rem 0.5rem',
                        borderRadius: 'var(--radius-xs)', border: '1px solid var(--border)',
                        fontFamily: 'var(--font-mono)',
                      }}>
                        🔄 {t.revision_count} revision{t.revision_count !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexShrink: 0 }}>
                    <button onClick={() => handleRevise(t.id)}
                      className="btn btn-secondary btn-sm" title="Mark as revised — increments revision counter">
                      🔄 Revised
                    </button>
                    <button onClick={() => handleToggleComplete(t)}
                      className={`btn btn-sm ${t.is_completed ? 'btn-secondary' : 'btn-success'}`}
                      title={t.is_completed ? 'Mark incomplete' : 'Mark as completed'}>
                      {t.is_completed ? '↩ Undo' : '✓ Done'}
                    </button>
                    <button onClick={() => handleDelete(t.id)}
                      className="btn btn-danger btn-icon btn-sm" title="Delete topic">
                      🗑
                    </button>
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
