import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const strength = password.length === 0 ? 0
    : password.length < 6 ? 1
      : password.length < 10 ? 2
        : /[A-Z]/.test(password) && /[0-9]/.test(password) ? 4 : 3;

  const strengthLabel = ['', 'Too Short', 'Weak', 'Medium', 'Strong'];
  const strengthColor = ['', 'var(--danger)', 'var(--orange)', 'var(--warning)', 'var(--success)'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!name || !email || !password) { setError('All fields are required.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }

    setSubmitting(true);
    const result = await register(name, email, password);
    setSubmitting(false);

    if (result.success) {
      setSuccess('Account created! Redirecting to login...');
      setTimeout(() => navigate('/login'), 1800);
    } else {
      setError(result.error);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--bg-primary)', position: 'relative' }}>
      <div className="bg-mesh" />

      <div style={{ width: '100%', maxWidth: '440px', zIndex: 1, position: 'relative' }} className="animate-fadein">
        {/* Logo */}
        <div style={{ marginBottom: '2rem' }}>
          <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.75rem', textDecoration: 'none' }}>
            <div style={{
              width: '38px', height: '38px', borderRadius: '9px',
              background: 'linear-gradient(135deg, #6366f1, #a855f7)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1rem', boxShadow: '0 0 18px rgba(99,102,241,0.4)',
            }}>⚡</div>
            <span style={{ fontWeight: 800, fontSize: '1.2rem' }}>Prep<span style={{ color: 'var(--primary)' }}>OS</span></span>
          </Link>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '0.4rem' }}>
            Create your account
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Your placement command center awaits
          </p>
        </div>

        {error && <div className="alert alert-danger"><span>⚠</span> {error}</div>}
        {success && <div className="alert alert-success"><span>✓</span> {success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input type="text" className="form-input" placeholder="Your full name"
              value={name} onChange={e => setName(e.target.value)} autoFocus required />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-input" placeholder="you@example.com"
              value={email} onChange={e => setEmail(e.target.value)} required />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input type={showPwd ? 'text' : 'password'} className="form-input"
                placeholder="At least 6 characters" style={{ paddingRight: '2.75rem' }}
                value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShowPwd(!showPwd)}
                style={{
                  position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem',
                  color: 'var(--text-muted)', padding: '0.2rem',
                }}>
                {showPwd ? '🙈' : '👁'}
              </button>
            </div>
            {/* Strength bar */}
            {password.length > 0 && (
              <div style={{ marginTop: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '3px', marginBottom: '0.3rem' }}>
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} style={{
                      flex: 1, height: '3px', borderRadius: '2px',
                      background: i <= strength ? strengthColor[strength] : 'var(--border)',
                      transition: 'var(--transition)',
                    }} />
                  ))}
                </div>
                <span style={{ fontSize: '0.75rem', color: strengthColor[strength], fontWeight: 600 }}>
                  {strengthLabel[strength]}
                </span>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input type={showPwd ? 'text' : 'password'} className="form-input"
              placeholder="Re-enter your password"
              value={confirmPassword} onChange={e => setConfirm(e.target.value)} required />
            {confirmPassword && password !== confirmPassword && (
              <p style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.3rem' }}>
                Passwords don't match
              </p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary"
            style={{ width: '100%', padding: '0.85rem', marginTop: '0.25rem', fontSize: '0.95rem' }}>
            {submitting
              ? <><span className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }} /> Creating account...</>
              : 'Create Account →'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '1.75rem' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};
