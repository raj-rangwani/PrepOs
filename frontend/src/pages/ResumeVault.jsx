import { useState, useEffect, useRef, useCallback } from 'react';
import { Navbar } from '../components/Navbar';
import api from '../api/axios';

// ─── Helper: format bytes to KB/MB ─────────────────────────────────────────
const formatBytes = (bytes) => {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

// ─── ATS Score Ring ────────────────────────────────────────────────────────
function ScoreRing({ score }) {
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';
  const label = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : 'Needs Work';
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
      <svg width="110" height="110" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
        <circle
          cx="50" cy="50" r="42" fill="none"
          stroke={color} strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 50 50)"
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
        <text x="50" y="46" textAnchor="middle" fill="white" fontSize="22" fontWeight="700">{score}</text>
        <text x="50" y="62" textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="10">/100</text>
      </svg>
      <span style={{ color, fontSize: '13px', fontWeight: 600 }}>{label}</span>
    </div>
  );
}

// ─── Readiness Badge ───────────────────────────────────────────────────────
function ReadinessBadge({ level }) {
  const map = {
    'ready': { color: '#22c55e', bg: 'rgba(34,197,94,0.15)', icon: '🚀' },
    'almost_ready': { color: '#f59e0b', bg: 'rgba(245,158,11,0.15)', icon: '⚡' },
    'needs_work': { color: '#ef4444', bg: 'rgba(239,68,68,0.15)', icon: '🔧' },
    'not_ready': { color: '#ef4444', bg: 'rgba(239,68,68,0.15)', icon: '🛠️' },
  };
  const key = level?.toLowerCase().trim().replace(/\s+/g, '_');
  const style = map[key] || map['needs_work'];
  const label = level?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '6px',
      padding: '5px 14px', borderRadius: '20px',
      background: style.bg, color: style.color,
      border: `1px solid ${style.color}40`, fontSize: '13px', fontWeight: 600
    }}>
      {style.icon} {label}
    </span>
  );
}

// ─── Skill Pill ───────────────────────────────────────────────────────────
function Pill({ label, color = 'rgba(99,102,241,0.2)', textColor = '#a5b4fc' }) {
  return (
    <span style={{
      padding: '3px 10px', borderRadius: '20px',
      background: color, color: textColor,
      fontSize: '12px', fontWeight: 500,
      border: `1px solid ${textColor}30`
    }}>{label}</span>
  );
}

// ─── Analysis Card ─────────────────────────────────────────────────────────
function AnalysisCard({ analysis }) {
  const [expanded, setExpanded] = useState({});
  if (!analysis) return null;

  const toggle = (key) => setExpanded(p => ({ ...p, [key]: !p[key] }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

      {/* Score + Readiness row */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'center',
        padding: '20px', borderRadius: '12px',
        background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)'
      }}>
        <ScoreRing score={analysis.ats_score || 0} />
        <div style={{ flex: 1 }}>
          <div style={{ marginBottom: '10px' }}>
            <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: 1 }}>Placement Readiness</span>
            <div style={{ marginTop: '6px' }}>
              <ReadinessBadge level={analysis.placement_readiness} />
            </div>
          </div>
          {analysis.candidate_level && (
            <div>
              <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: 1 }}>Level</span>
              <div style={{ color: 'white', fontWeight: 600, marginTop: '4px' }}>{analysis.candidate_level}</div>
            </div>
          )}
        </div>
      </div>

      {/* Technical Skills */}
      {analysis.technical_skills?.length > 0 && (
        <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '10px' }}>🛠 Technical Skills</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {analysis.technical_skills.map((s, i) => <Pill key={i} label={s} />)}
          </div>
        </div>
      )}

      {/* Strengths */}
      {analysis.strengths?.length > 0 && (
        <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.15)' }}>
          <div style={{ color: '#86efac', fontSize: '12px', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '10px' }}>✅ Strengths</div>
          <ul style={{ margin: 0, padding: '0 0 0 16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {analysis.strengths.map((s, i) => (
              <li key={i} style={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px' }}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Improvement Areas */}
      {analysis.improvement_areas?.length > 0 && (
        <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)' }}>
          <div style={{ color: '#fca5a5', fontSize: '12px', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '10px' }}>⚠️ Areas to Improve</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {analysis.improvement_areas.map((item, i) => (
              <div key={i} style={{ padding: '10px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)' }}>
                <div style={{ color: '#fca5a5', fontWeight: 600, marginBottom: '4px' }}>{item.area}</div>
                <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '13px' }}>{item.suggestion}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Missing Keywords */}
      {analysis.missing_keywords?.length > 0 && (
        <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.15)' }}>
          <div style={{ color: '#fcd34d', fontSize: '12px', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '10px' }}>🔑 Missing Keywords</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {analysis.missing_keywords.map((k, i) => (
              <Pill key={i} label={k} color="rgba(245,158,11,0.15)" textColor="#fcd34d" />
            ))}
          </div>
        </div>
      )}

      {/* Action Items */}
      {analysis.action_items?.length > 0 && (
        <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}>
          <div style={{ color: '#a5b4fc', fontSize: '12px', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '10px' }}>📋 Action Items</div>
          <ol style={{ margin: 0, padding: '0 0 0 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {analysis.action_items.map((item, i) => (
              <li key={i} style={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px' }}>{item}</li>
            ))}
          </ol>
        </div>
      )}

      {/* Projects & Experience (collapsible) */}
      {(analysis.projects?.length > 0 || analysis.project_highlights?.length > 0 || analysis.experience_highlights?.length > 0) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {[
            { key: 'projects', label: '🚀 Projects', data: analysis.projects || analysis.project_highlights },
            { key: 'exp', label: '💼 Experience Highlights', data: analysis.experience_highlights },
          ].map(({ key, label, data }) => data?.length > 0 && (
            <div key={key} style={{ borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden' }}>
              <button
                onClick={() => toggle(key)}
                style={{
                  width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '14px 16px', background: 'rgba(255,255,255,0.03)',
                  border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.7)', fontSize: '13px', fontWeight: 600
                }}
              >
                <span>{label} ({data.length})</span>
                <span style={{ transition: 'transform 0.2s', transform: expanded[key] ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
              </button>
              {expanded[key] && (
                <ul style={{ margin: 0, padding: '12px 16px 16px 32px', display: 'flex', flexDirection: 'column', gap: '6px', background: 'rgba(0,0,0,0.2)' }}>
                  {data.map((item, i) => (
                    <li key={i} style={{ color: 'rgba(255,255,255,0.75)', fontSize: '13px' }}>
                      {typeof item === 'string'
                        ? item
                        : item.name
                          ? `${item.name}${item.tech_stack?.length ? ` (${item.tech_stack.join(', ')})` : ''} — ${item.impact || ''}`
                          : `${item.title || ''} ${item.company ? `@ ${item.company}` : ''} ${item.duration ? `(${item.duration})` : ''} — ${item.impact || ''}`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Resume Card ───────────────────────────────────────────────────────────
function ResumeCard({ resume, onSelect, onDelete, onSetPrimary, onReAnalyze, selected }) {
  const [deleting, setDeleting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [promoting, setPromoting] = useState(false);

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!confirm(`Delete "${resume.original_name}"? This cannot be undone.`)) return;
    setDeleting(true);
    await onDelete(resume.id);
    setDeleting(false);
  };

  const handleReAnalyze = async (e) => {
    e.stopPropagation();
    setAnalyzing(true);
    await onReAnalyze(resume.id);
    setAnalyzing(false);
  };

  const handleSetPrimary = async (e) => {
    e.stopPropagation();
    setPromoting(true);
    await onSetPrimary(resume.id);
    setPromoting(false);
  };

  const isSelected = selected?.id === resume.id;
  const analysisObj = resume.analysis || resume.ai_analysis;
  const ats = analysisObj?.ats_score;
  const atsColor = ats >= 80 ? '#22c55e' : ats >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div
      onClick={() => onSelect(resume)}
      style={{
        padding: '14px 16px', borderRadius: '12px', cursor: 'pointer',
        border: isSelected ? '1px solid rgba(99,102,241,0.6)' : '1px solid rgba(255,255,255,0.08)',
        background: isSelected ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.03)',
        transition: 'all 0.2s',
        display: 'flex', alignItems: 'center', gap: '12px'
      }}
    >
      {/* PDF icon */}
      <div style={{
        width: '40px', height: '40px', borderRadius: '10px',
        background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center',
        justifyContent: 'center', fontSize: '20px', flexShrink: 0
      }}>📄</div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{
            color: 'white', fontWeight: 600, fontSize: '14px',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '200px'
          }}>{resume.original_name}</span>
          {resume.is_primary && (
            <span style={{ padding: '2px 8px', borderRadius: '20px', background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', fontSize: '11px', fontWeight: 600, flexShrink: 0 }}>⭐ Primary</span>
          )}
        </div>
        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginTop: '3px' }}>
          {formatBytes(resume.file_size || resume.file_size_bytes)} · {new Date(resume.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          {resume.target_role && <span> · 🎯 {resume.target_role}</span>}
        </div>
      </div>

      {/* ATS score badge */}
      {ats != null && (
        <div style={{
          padding: '4px 10px', borderRadius: '20px',
          background: `${atsColor}20`, color: atsColor,
          fontSize: '13px', fontWeight: 700, flexShrink: 0
        }}>{ats}</div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }} onClick={e => e.stopPropagation()}>
        {!resume.is_primary && (
          <button
            onClick={handleSetPrimary}
            disabled={promoting}
            title="Set as Primary"
            style={{ padding: '5px 8px', borderRadius: '8px', border: '1px solid rgba(99,102,241,0.3)', background: 'transparent', color: '#a5b4fc', cursor: 'pointer', fontSize: '14px' }}
          >{promoting ? '…' : '⭐'}</button>
        )}
        <button
          onClick={handleReAnalyze}
          disabled={analyzing}
          title="Re-analyze with AI"
          style={{ padding: '5px 8px', borderRadius: '8px', border: '1px solid rgba(245,158,11,0.3)', background: 'transparent', color: '#fcd34d', cursor: 'pointer', fontSize: '14px' }}
        >{analyzing ? '⟳' : '🤖'}</button>
        <button
          onClick={handleDelete}
          disabled={deleting}
          title="Delete"
          style={{ padding: '5px 8px', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.3)', background: 'transparent', color: '#f87171', cursor: 'pointer', fontSize: '14px' }}
        >{deleting ? '…' : '🗑'}</button>
      </div>
    </div>
  );
}

// ─── Drop Zone ─────────────────────────────────────────────────────────────
function DropZone({ onFileSelect, uploading, uploadProgress }) {
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef();

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') onFileSelect(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => !uploading && fileRef.current.click()}
      style={{
        border: `2px dashed ${dragging ? 'rgba(99,102,241,0.8)' : 'rgba(255,255,255,0.15)'}`,
        borderRadius: '16px', padding: '40px 24px', textAlign: 'center',
        cursor: uploading ? 'default' : 'pointer',
        background: dragging ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.02)',
        transition: 'all 0.2s',
      }}
    >
      <input ref={fileRef} type="file" accept=".pdf" style={{ display: 'none' }}
        onChange={e => { if (e.target.files[0]) onFileSelect(e.target.files[0]); e.target.value = ''; }} />
      {uploading ? (
        <div>
          <div style={{ fontSize: '36px', marginBottom: '10px' }}>⏳</div>
          <div style={{ color: 'rgba(255,255,255,0.7)', marginBottom: '12px' }}>Uploading & Analyzing with AI...</div>
          <div style={{ height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
            <div style={{ height: '100%', borderRadius: '3px', background: 'linear-gradient(90deg, #6366f1, #8b5cf6)', width: `${uploadProgress}%`, transition: 'width 0.3s' }} />
          </div>
          <div style={{ color: '#a5b4fc', fontSize: '13px', marginTop: '8px' }}>{uploadProgress}%</div>
        </div>
      ) : (
        <div>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>📄</div>
          <div style={{ color: 'white', fontWeight: 600, marginBottom: '6px' }}>Drop your PDF resume here</div>
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px' }}>or click to browse · PDF only · max 5MB</div>
        </div>
      )}
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────
function Toast({ toasts }) {
  return (
    <div style={{ position: 'fixed', top: '80px', right: '20px', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {toasts.map(t => (
        <div key={t.id} style={{
          padding: '12px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: 500,
          background: t.type === 'success' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
          border: `1px solid ${t.type === 'success' ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
          color: t.type === 'success' ? '#86efac' : '#fca5a5',
          backdropFilter: 'blur(12px)',
          animation: 'slideIn 0.3s ease',
        }}>{t.msg}</div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
export default function ResumeVault() {
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [targetRole, setTargetRole] = useState('');
  const [toasts, setToasts] = useState([]);
  const toastIdRef = useRef(0);

  // ─── Toast helper ────────────────────────────────────────────────────────
  const showToast = useCallback((msg, type = 'success') => {
    const id = ++toastIdRef.current;
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3500);
  }, []);

  // ─── Fetch all resumes ───────────────────────────────────────────────────
  const fetchResumes = useCallback(async () => {
    try {
      const { data } = await api.get('/resumes');
      setResumes(data.resumes || data.data || []);
    } catch {
      showToast('Failed to load resumes', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchResumes(); }, [fetchResumes]);

  // Auto-select primary resume on load
  useEffect(() => {
    if (!selectedResume && resumes.length > 0) {
      const primary = resumes.find(r => r.is_primary) || resumes[0];
      setSelectedResume(primary);
    }
  }, [resumes, selectedResume]);

  // ─── Upload handler ──────────────────────────────────────────────────────
  const handleFileSelect = async (file) => {
    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('resume', file);
    if (targetRole.trim()) formData.append('target_role', targetRole.trim());

    try {
      // Simulate progress (real XHR progress needs onUploadProgress)
      const progressInterval = setInterval(() => {
        setUploadProgress(p => Math.min(p + 8, 85));
      }, 300);

      const { data } = await api.post('/resumes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      clearInterval(progressInterval);
      setUploadProgress(100);

      showToast('Resume uploaded & analyzed! 🎉');
      setTargetRole('');
      await fetchResumes();
      // Select the newly uploaded one
      const uploaded = data.resume || data.data;
      if (uploaded) setSelectedResume(uploaded);
    } catch (err) {
      const msg = err.response?.data?.message || 'Upload failed';
      showToast(msg, 'error');
    } finally {
      setTimeout(() => { setUploading(false); setUploadProgress(0); }, 500);
    }
  };

  // ─── Re-analyze ──────────────────────────────────────────────────────────
  const handleReAnalyze = async (id) => {
    try {
      const { data } = await api.post(`/resumes/${id}/analyze`);
      showToast('AI re-analysis complete! 🤖');
      await fetchResumes();
      const updated = data.resume || data.data;
      if (selectedResume?.id === id && updated) setSelectedResume(updated);
    } catch (err) {
      showToast(err.response?.data?.message || 'Re-analysis failed', 'error');
    }
  };

  // ─── Set primary ────────────────────────────────────────────────────────
  const handleSetPrimary = async (id) => {
    try {
      await api.patch(`/resumes/${id}/set-primary`);
      showToast('Primary resume updated ⭐');
      await fetchResumes();
    } catch {
      showToast('Failed to update primary', 'error');
    }
  };

  // ─── Delete ──────────────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    try {
      await api.delete(`/resumes/${id}`);
      showToast('Resume deleted');
      if (selectedResume?.id === id) setSelectedResume(null);
      await fetchResumes();
    } catch {
      showToast('Delete failed', 'error');
    }
  };

  // ─── Select from list ────────────────────────────────────────────────────
  const handleSelect = async (resume) => {
    // Fetch full details (with analysis JSON) for selected
    try {
      const { data } = await api.get(`/resumes/${resume.id}`);
      setSelectedResume(data.resume || data.data || resume);
    } catch {
      setSelectedResume(resume);
    }
  };

  // ─── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="page-wrap">
      <div className="bg-mesh" />
      <Navbar />
      <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
        <Toast toasts={toasts} />

        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700, color: 'white', margin: 0 }}>📄 Resume Vault</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', marginTop: '6px', fontSize: '14px' }}>
            Upload your resume — Gemini AI will analyze ATS score, skills, and placement readiness
          </p>
        </div>

        {/* Stats bar */}
        {resumes.length > 0 && (
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '12px', marginBottom: '24px'
          }}>
            {[
              { label: 'Total Resumes', value: resumes.length, icon: '📄' },
              { label: 'Best ATS Score', value: Math.max(0, ...resumes.map(r => (r.analysis || r.ai_analysis)?.ats_score || 0)), icon: '🎯' },
              { label: 'Avg ATS Score', value: resumes.length ? Math.round(resumes.reduce((s, r) => s + ((r.analysis || r.ai_analysis)?.ats_score || 0), 0) / resumes.length) : 0, icon: '📊' },
              { label: 'Primary Set', value: resumes.some(r => r.is_primary) ? 'Yes ⭐' : 'None', icon: '📌' },
            ].map((stat, i) => (
              <div key={i} style={{
                padding: '14px 16px', borderRadius: '12px',
                background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)'
              }}>
                <div style={{ fontSize: '20px', marginBottom: '4px' }}>{stat.icon}</div>
                <div style={{ color: 'white', fontWeight: 700, fontSize: '20px' }}>{stat.value}</div>
                <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>{stat.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Main Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: resumes.length > 0 ? '340px 1fr' : '1fr', gap: '20px' }}>

          {/* LEFT COLUMN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Upload section */}
            <div style={{ padding: '20px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '12px' }}>Upload New Resume</div>
              <input
                type="text"
                placeholder="Target role (optional) e.g. SDE-2 at Google"
                value={targetRole}
                onChange={e => setTargetRole(e.target.value)}
                style={{
                  width: '100%', marginBottom: '12px', padding: '10px 14px',
                  borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)',
                  background: 'rgba(255,255,255,0.05)', color: 'white', fontSize: '13px',
                  outline: 'none', boxSizing: 'border-box'
                }}
              />
              <DropZone onFileSelect={handleFileSelect} uploading={uploading} uploadProgress={uploadProgress} />
            </div>

            {/* Resume list */}
            {loading ? (
              <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', padding: '20px' }}>Loading...</div>
            ) : resumes.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'rgba(255,255,255,0.3)' }}>
                <div style={{ fontSize: '36px', marginBottom: '8px' }}>📂</div>
                <div>No resumes yet. Upload your first one!</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: 1 }}>Your Resumes ({resumes.length})</div>
                {resumes.map(r => (
                  <ResumeCard
                    key={r.id}
                    resume={r}
                    selected={selectedResume}
                    onSelect={handleSelect}
                    onDelete={handleDelete}
                    onSetPrimary={handleSetPrimary}
                    onReAnalyze={handleReAnalyze}
                  />
                ))}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN — AI Analysis panel */}
          {resumes.length > 0 && (
            <div style={{ padding: '24px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', minHeight: '400px' }}>
              {selectedResume ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <div style={{ color: 'white', fontWeight: 700, fontSize: '16px' }}>{selectedResume.original_name}</div>
                      <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginTop: '3px' }}>
                        {formatBytes(selectedResume.file_size || selectedResume.file_size_bytes)} · Uploaded {new Date(selectedResume.created_at).toLocaleDateString('en-IN')}
                      </div>
                    </div>
                    <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>
                      Click 🤖 to re-analyze with latest AI
                    </div>
                  </div>
                  {(selectedResume.analysis || selectedResume.ai_analysis) ? (
                    <AnalysisCard analysis={selectedResume.analysis || selectedResume.ai_analysis} />
                  ) : (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.3)' }}>
                      <div style={{ fontSize: '36px', marginBottom: '10px' }}>🤖</div>
                      <div>No AI analysis yet.</div>
                      <div style={{ fontSize: '13px', marginTop: '6px' }}>Click the 🤖 button on the card to analyze.</div>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'rgba(255,255,255,0.3)', gap: '12px' }}>
                  <div style={{ fontSize: '48px' }}>👈</div>
                  <div>Select a resume to view AI analysis</div>
                </div>
              )}
            </div>
          )}
        </div>

        <style>{`
        @keyframes slideIn {
          from { transform: translateX(40px); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
      `}</style>
      </div>
    </div>
  );
}
