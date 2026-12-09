import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

const navigation = [
  { to: '/', label: 'Overview', icon: 'dashboard', end: true },
  { to: '/doctors', label: 'Find a doctor', icon: 'doctor', patientOnly: true },
  { to: '/book', label: 'Book appointment', icon: 'plus', patientOnly: true },
  { to: '/appointments', label: 'Appointments', icon: 'calendar' },
  { to: '/profile', label: 'My profile', icon: 'user' }
];

export default function AppShell({ children }) {
  const { user, logout, sessionError } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [noticeError, setNoticeError] = useState('');
  const noticeRef = useRef(null);

  useEffect(() => {
    api.get('/appointments/mine')
      .then(({ data }) => setAppointments(Array.isArray(data) ? data : []))
      .catch((error) => setNoticeError(error.response?.data?.message || 'Notifications could not be loaded.'));
    const refreshAppointments = () => {
      api.get('/appointments/mine')
        .then(({ data }) => {
          setAppointments(Array.isArray(data) ? data : []);
          setNoticeError('');
        })
        .catch((error) => setNoticeError(error.response?.data?.message || 'Notifications could not be loaded.'));
    };
    window.addEventListener('appointments:updated', refreshAppointments);
    return () => window.removeEventListener('appointments:updated', refreshAppointments);
  }, []);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (noticeRef.current && !noticeRef.current.contains(event.target)) setNoticeOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  const todayString = today.toISOString().slice(0, 10);
  const pending = appointments.filter((appointment) => user?.role === 'doctor'
    ? appointment.status === 'pending'
    : appointment.date >= todayString && ['pending', 'confirmed'].includes(appointment.status));

  const signOut = () => {
    if (window.confirm('Are you sure you want to log out?')) {
      logout();
      navigate('/login', { replace: true });
    }
  };

  const links = navigation.filter((item) => !item.patientOnly || user?.role === 'patient');

  return (
    <div className={`app-layout${menuOpen ? ' sidebar-open' : ''}`}>
      {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className="sidebar">
        <NavLink to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><Icon name="activity" size={22} /></span>
          <span>Medi<span>Book</span></span>
        </NavLink>
        <div className="sidebar-label">MENU</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon name={item.icon} size={19} /><span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-help">
          <span className="help-mark"><Icon name="shield" size={20} /></span>
          <strong>Your health, organized</strong>
          <p>Manage your care and appointments in one place.</p>
          {user?.role === 'patient' && <NavLink to="/doctors">Find a doctor <Icon name="arrow" size={14} /></NavLink>}
        </div>
        <button className="side-link sidebar-logout" onClick={signOut}>
          <Icon name="logout" size={19} /><span>Log out</span>
        </button>
      </aside>

      <div className="app-content">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
          <div className="topbar-context">
            <span className="topbar-overline">YOUR CARE, SIMPLIFIED</span>
            <span className="topbar-title">MediBook Health Portal</span>
          </div>
          <div className="topbar-actions">
            <div className="notification-wrap" ref={noticeRef}>
              <button className="icon-button notification-button" aria-label="Appointment notifications" onClick={() => setNoticeOpen(!noticeOpen)}>
                <Icon name="bell" size={19} />
                {pending.length > 0 && <span className="notification-dot">{pending.length > 9 ? '9+' : pending.length}</span>}
              </button>
              {noticeOpen && (
                <div className="notification-popover">
                  <div className="popover-heading"><strong>Appointments</strong><span>{pending.length} updates</span></div>
                  {noticeError ? <p className="popover-empty">{noticeError}</p> : pending.length ? pending.slice(0, 4).map((appointment) => (
                    <button className="notification-item" key={appointment._id} onClick={() => { setNoticeOpen(false); navigate('/appointments'); }}>
                      <span className="notice-icon"><Icon name="calendar" size={17} /></span>
                      <span><strong>{user?.role === 'doctor' ? appointment.patient?.name : `Dr. ${appointment.doctor?.name}`}</strong><small>{appointment.status === 'pending' ? (user?.role === 'doctor' ? 'Needs your review' : 'Awaiting doctor confirmation') : 'Appointment confirmed'} · {appointment.date}</small></span>
                    </button>
                  )) : <p className="popover-empty">You’re all caught up. No appointment updates.</p>}
                  <NavLink to="/appointments" className="popover-link" onClick={() => setNoticeOpen(false)}>View all appointments <Icon name="arrow" size={15} /></NavLink>
                </div>
              )}
            </div>
            <NavLink to="/profile" className="profile-chip">
              <span className="profile-avatar">{(user?.name || 'U').trim().charAt(0).toUpperCase()}</span>
              <span className="profile-chip-text"><strong>{user?.name}</strong><small>{user?.role === 'doctor' ? 'Doctor' : 'Patient'}</small></span>
              <Icon name="chevron" size={16} />
            </NavLink>
          </div>
        </header>
        <main className="page-content">
          {sessionError && <div className="alert alert-warning session-alert" role="status">{sessionError}</div>}
          {children}
        </main>
        <footer className="app-footer"><span>© {new Date().getFullYear()} MediBook</span><span>Care that fits your life.</span></footer>
      </div>
    </div>
  );
}
