import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import { API_BASE_URL } from '../api';

export default function Auth({ mode }) {
  const { submit, sessionError } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isRegister = mode === 'register';

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const body = isRegister
        ? { name: form.name.trim(), email: form.email.trim(), password: form.password, phone: form.phone.trim() }
        : { email: form.email.trim(), password: form.password };
      await submit(mode, body);
    } catch (requestError) {
      const message = requestError.response?.data?.message
        || (requestError.request
          ? `Could not reach the MediBook API at ${API_BASE_URL}. Check that the backend is running and try again.`
          : requestError.message)
        || 'Unable to connect. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <Link to="/login" className="brand auth-brand">
          <span className="brand-mark"><Icon name="activity" size={22} /></span>
          <span>Medi<span>Book</span></span>
        </Link>
        <div className="auth-promo">
          <span className="eyebrow"><Icon name="spark" size={15} /> CARE, WITHOUT THE WAIT</span>
          <h1>Better care starts with a <span>simple booking.</span></h1>
          <p>Find a doctor, book a time that works, and keep your healthcare journey organized in one place.</p>
          <div className="promo-card">
            <span className="promo-icon"><Icon name="calendar" size={21} /></span>
            <span><strong>Appointments made simple</strong><small>Everything you need for your next visit.</small></span>
            <span className="promo-check"><Icon name="check" size={17} /></span>
          </div>
        </div>
        <div className="auth-decoration decoration-one" />
        <div className="auth-decoration decoration-two" />
        <span className="auth-caption">Thoughtful care. Seamlessly connected.</span>
      </section>
      <section className="auth-form-area">
        <div className="auth-form-wrap">
          <span className="form-eyebrow">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</span>
          <h2>{isRegister ? 'Create your account' : 'Sign in to MediBook'}</h2>
          <p className="auth-subtitle">{isRegister ? 'Your healthcare, all in one place.' : 'Enter your details to access your health portal.'}</p>
          {sessionError && <div className="alert alert-warning" role="status">{sessionError}</div>}
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <label className="field-label">Full name
                <input autoComplete="name" value={form.name} onChange={update('name')} placeholder="Your full name" required maxLength={100} />
              </label>
            )}
            <label className="field-label">Email address
              <input autoComplete="email" type="email" value={form.email} onChange={update('email')} placeholder="you@example.com" required />
            </label>
            {isRegister && (
              <label className="field-label">Phone number
                <input autoComplete="tel" type="tel" value={form.phone} onChange={update('phone')} placeholder="Your contact number" required maxLength={30} />
              </label>
            )}
            <label className="field-label">Password
              <input autoComplete={isRegister ? 'new-password' : 'current-password'} type="password" value={form.password} onChange={update('password')} placeholder="At least 6 characters" required minLength={6} />
            </label>
            <button type="submit" className="button button-primary auth-submit" disabled={loading}>
              {loading ? <><span className="button-spinner" /> {isRegister ? 'Creating account…' : 'Signing in…'}</> : <>{isRegister ? 'Create account' : 'Sign in'} <Icon name="arrow" size={17} /></>}
            </button>
          </form>
          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to MediBook?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link>
          </p>
          <div className="auth-security"><Icon name="shield" size={16} /> Your account is protected and secure.</div>
        </div>
      </section>
    </main>
  );
}
