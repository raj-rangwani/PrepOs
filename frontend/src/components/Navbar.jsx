import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: '⚡' },
  { path: '/applications', label: 'Applications', icon: '💼' },
  { path: '/prep-tracker', label: 'Prep Tracker', icon: '🧠' },
  { path: '/resume-vault', label: 'Resume Vault', icon: '📄' },
  { path: '/mock-interview', label: 'Mock AI', icon: '🤖' },
];

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 100,
      borderBottom: '1px solid var(--border)',
      background: 'rgba(7, 9, 15, 0.85)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
    }}>
      <div className="container" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: '62px',
      }}>
        {/* Brand */}
        <Link to="/dashboard" style={{
          display: 'flex', alignItems: 'center', gap: '0.6rem',
          fontWeight: 800, fontSize: '1.15rem', letterSpacing: '-0.02em',
          textDecoration: 'none',
        }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: 'linear-gradient(135deg, #6366f1, #a855f7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.95rem', boxShadow: '0 0 14px rgba(99,102,241,0.4)',
          }}>⚡</div>
          <span>Prep<span style={{ color: 'var(--primary)' }}>OS</span></span>
        </Link>

        {/* Nav items */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          {NAV_ITEMS.map(({ path, label, icon }) => {
            const active = pathname === path || (path !== '/dashboard' && pathname.startsWith(path));
            return (
              <Link key={path} to={path} style={{
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.45rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.875rem', fontWeight: active ? 700 : 500,
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                background: active ? 'rgba(99,102,241,0.12)' : 'transparent',
                border: `1px solid ${active ? 'rgba(99,102,241,0.25)' : 'transparent'}`,
                transition: 'var(--transition)',
                textDecoration: 'none',
              }}
                onMouseOver={e => { if (!active) { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.color = 'var(--text-primary)'; } }}
                onMouseOut={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)'; } }}
              >
                <span>{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>

        {/* User + logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.6rem',
            padding: '0.3rem 0.75rem 0.3rem 0.3rem',
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: '999px',
          }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366f1, #a855f7)',
              color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.75rem', fontWeight: 700,
            }}>
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.name}</span>
          </div>

          <button onClick={handleLogout} className="btn btn-ghost btn-sm"
            style={{ color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};
