import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';
import api from '../api/axios';

const StatCard = ({ label, value, icon, color, sub }) => (
  <div className="card stat-card">
    <div className="stat-glow" style={{ background: color }} />
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          {label}
        </p>
        <p style={{ fontSize: '2.1rem', fontWeight: 800, marginTop: '0.3rem', letterSpacing: '-0.02em', color }}>
          {value}
        </p>
      </div>
      <div style={{
        width: '44px', height: '44px', borderRadius: 'var(--radius-sm)',
        background: `${color}1a`, display: 'flex', alignItems: 'center',
        justifyContent: 'center', fontSize: '1.3rem',
        border: `1px solid ${color}30`,
      }}>
        {icon}
      </div>
    </div>
    {sub && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>{sub}</p>}
  </div>
);

export const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ apps: 0, prep: 0, health: 'checking', appsByStatus: {} });
  const [recentApps, setRecentApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [healthRes, appsRes, prepRes] = await Promise.allSettled([
          api.get('/health'),
          api.get('/applications'),
          api.get('/prep-topics'),
        ]);

        const apps = appsRes.status === 'fulfilled' ? appsRes.value.data?.applications || [] : [];
        const prep = prepRes.status === 'fulfilled' ? prepRes.value.data?.topics || [] : [];
        const healthy = healthRes.status === 'fulfilled' && healthRes.value.data?.status === 'success';

        // Count by status
        const byStatus = apps.reduce((acc, a) => {
          acc[a.status] = (acc[a.status] || 0) + 1;
          return acc;
        }, {});

        setStats({ apps: apps.length, prep: prep.length, health: healthy ? 'healthy' : 'down', appsByStatus: byStatus });
        setRecentApps(apps.slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const getHour = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  };

  const statusStyles = {
    bookmarked: 'status-bookmarked',
    applied: 'status-applied',
    oa: 'status-oa',
    interview: 'status-interview',
    offer: 'status-offer',
    rejected: 'status-rejected',
    withdrawn: 'status-withdrawn',
  };

  return (
    <div className="page-wrap">
      <div className="bg-mesh" />
      <Navbar />

      <main className="container" style={{ padding: '2.5rem 2rem', position: 'relative', zIndex: 1 }}>

        {/* ── Greeting ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
              <h1 style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
                {getHour()}, {user?.name?.split(' ')[0]} 👋
              </h1>
              <span className={`badge ${stats.health === 'healthy' ? 'badge-success' : 'badge-warning'}`}
                style={{ fontSize: '0.68rem' }}>
                {stats.health === 'healthy' ? '● Live' : '○ Connecting'}
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Here's your placement readiness snapshot for today.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <Link to="/applications" className="btn btn-primary btn-sm">
              + New Application
            </Link>
            <Link to="/prep-tracker" className="btn btn-secondary btn-sm">
              + Add Topic
            </Link>
          </div>
        </div>

        {/* ── Stats Row ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem', marginBottom: '2.5rem' }}>
          <StatCard label="Total Applications" value={loading ? '—' : stats.apps} icon="💼" color="#6366f1" sub="Across all pipeline stages" />
          <StatCard label="Prep Topics" value={loading ? '—' : stats.prep} icon="🧠" color="#a855f7" sub="DSA, System Design & more" />
          <StatCard label="Interviews" value={loading ? '—' : (stats.appsByStatus?.interview || 0)} icon="🎤" color="#f59e0b" sub="Currently in interview stage" />
          <StatCard label="Offers" value={loading ? '—' : (stats.appsByStatus?.offer || 0)} icon="🎉" color="#10b981" sub="Offers received" />
        </div>

        {/* ── Pipeline Status Bar ── */}
        {!loading && stats.apps > 0 && (
          <div className="card" style={{ marginBottom: '2.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Application Pipeline</h2>
              <Link to="/applications" className="btn btn-ghost btn-xs" style={{ color: 'var(--primary)' }}>View All →</Link>
            </div>
            <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
              {[
                { key: 'bookmarked', label: 'Bookmarked', emoji: '📌' },
                { key: 'applied', label: 'Applied', emoji: '📤' },
                { key: 'oa', label: 'OA', emoji: '📝' },
                { key: 'interview', label: 'Interview', emoji: '🎤' },
                { key: 'offer', label: 'Offer', emoji: '🎉' },
                { key: 'rejected', label: 'Rejected', emoji: '❌' },
              ].map(({ key, label, emoji }) => (
                <div key={key} style={{ textAlign: 'center', minWidth: '64px' }}>
                  <div style={{ fontSize: '1.1rem', marginBottom: '0.3rem' }}>{emoji}</div>
                  <p style={{ fontSize: '1.4rem', fontWeight: 800, lineHeight: 1 }}>
                    {stats.appsByStatus[key] || 0}
                  </p>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Bottom Grid: Recent Apps + Modules ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>

          {/* Recent Applications */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Recent Applications</h2>
              <Link to="/applications" className="btn btn-ghost btn-xs" style={{ color: 'var(--primary)' }}>See All →</Link>
            </div>

            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                <div className="spinner" />
              </div>
            ) : recentApps.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <span className="empty-icon">💼</span>
                <p>No applications yet. Start tracking your job pipeline!</p>
                <Link to="/applications" className="btn btn-primary btn-sm">Track First Application</Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recentApps.map(app => (
                  <div key={app.id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '0.75rem', background: 'var(--bg-secondary)',
                    borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)',
                  }}>
                    <div>
                      <p style={{ fontWeight: 700, fontSize: '0.9rem' }}>{app.company_name}</p>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{app.role}</p>
                    </div>
                    <span className={`badge ${statusStyles[app.status]}`} style={{ fontSize: '0.68rem' }}>
                      {app.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Modules */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[
              {
                icon: '📊', title: 'Application Tracker',
                desc: 'Full Kanban pipeline — Bookmarked → Applied → OA → Interview → Offer',
                to: '/applications', ready: true,
              },
              {
                icon: '🧠', title: 'Prep Tracker',
                desc: 'Spaced revision with confidence ratings and revision counter',
                to: '/prep-tracker', ready: true,
              },
              {
                icon: '📄', title: 'Resume Vault',
                desc: 'AI-driven ATS score, skills breakdown & placement readiness analysis',
                to: '/resume-vault', ready: true,
              },
              {
                icon: '🤖', title: 'AI Mock Interview',
                desc: 'Gemini-powered turn-by-turn mock with rubric grading & debrief',
                to: '/mock-interview', ready: true,
              },
              {
                icon: '📈', title: 'Analytics',
                desc: 'Application funnel charts and prep radar visualization',
                to: '#', ready: false, phase: 'Phase 7',
              },
            ].map(({ icon, title, desc, to, ready, phase }) => (
              <div key={title} className="card" style={{ padding: '1rem 1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '1.25rem', marginTop: '0.1rem' }}>{icon}</span>
                    <div>
                      <p style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.2rem' }}>{title}</p>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{desc}</p>
                    </div>
                  </div>
                  {ready
                    ? <Link to={to} className="btn btn-primary btn-xs" style={{ flexShrink: 0 }}>Open →</Link>
                    : <span className="badge badge-warning" style={{ flexShrink: 0 }}>{phase}</span>
                  }
                </div>
              </div>
            ))}
          </div>

        </div>
      </main>
    </div>
  );
};
