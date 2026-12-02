import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please fill in both fields.'); return; }
    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);
    result.success ? navigate('/dashboard') : setError(result.error);
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      background: 'var(--bg-primary)',
    }}>
      <div className="bg-mesh" />

      {/* Left — decorative panel */}
      <div style={{
        display: 'none',
        flex: 1, background: 'linear-gradient(145deg, rgba(99,102,241,0.08) 0%, rgba(168,85,247,0.06) 100%)',
        borderRight: '1px solid var(--border)',
        padding: '3rem', flexDirection: 'column', justifyContent: 'space-between',
        '@media (minWidth: 900px)': { display: 'flex' },
      }}>
        {/* testimonials / features placeholder */}
      </div>

      {/* Right — form */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '2rem', zIndex: 1, position: 'relative',
      }}>
        <div style={{ width: '100%', maxWidth: '400px' }} className="animate-fadein">

          {/* Logo */}
          <div style={{ marginBottom: '2rem' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.6rem',
              marginBottom: '1.75rem',
            }}>
              <div style={{
                width: '40px', height: '40px', borderRadius: '10px',
                background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.1rem', boxShadow: '0 0 20px rgba(99,102,241,0.4)',
              }}>⚡</div>
              <span style={{ fontWeight: 800, fontSize: '1.3rem', letterSpacing: '-0.02em' }}>
                Prep<span style={{ color: 'var(--primary)' }}>OS</span>
              </span>
            </div>

            <h1 style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '0.4rem' }}>
              Welcome back
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Sign in to your placement command center
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="alert alert-danger">
              <span>⚠</span> {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email Address</label>
              <input id="email" type="email" className="form-input"
                placeholder="you@example.com"
                value={email} onChange={e => setEmail(e.target.value)}
                autoComplete="email" autoFocus required />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <label className="form-label" style={{ margin: 0 }} htmlFor="password">Password</label>
              </div>
              <div style={{ position: 'relative' }}>
                <input id="password" type={showPwd ? 'text' : 'password'} className="form-input"
                  placeholder="••••••••" style={{ paddingRight: '2.75rem' }}
                  value={password} onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password" required />
                <button type="button" onClick={() => setShowPwd(!showPwd)}
                  style={{
                    position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: '1rem', color: 'var(--text-muted)', padding: '0.2rem',
                  }}>
                  {showPwd ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn btn-primary"
              style={{ width: '100%', padding: '0.85rem', marginTop: '0.5rem', fontSize: '0.95rem' }}>
              {submitting
                ? <><span className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }} /> Signing in...</>
                : 'Sign In →'}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '1.75rem' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>
              Create one for free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
