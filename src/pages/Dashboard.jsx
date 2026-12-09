import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import AppointmentCard from '../components/AppointmentCard';
import DoctorCard from '../components/DoctorCard';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';

function localDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [doctorQuery, setDoctorQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const doctorRole = user?.role === 'doctor';

  useEffect(() => {
    let active = true;
    const requests = [api.get('/appointments/mine')];
    if (!doctorRole) requests.push(api.get('/doctors'));
    Promise.all(requests)
      .then(([appointmentResponse, doctorResponse]) => {
        if (!active) return;
        setAppointments(Array.isArray(appointmentResponse.data) ? appointmentResponse.data : []);
        setDoctors(Array.isArray(doctorResponse?.data) ? doctorResponse.data : []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Your dashboard data could not be loaded.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [doctorRole]);

  const upcoming = useMemo(() => appointments
    .filter((appointment) => appointment.date >= localDate() && ['pending', 'confirmed'].includes(appointment.status))
    .sort((a, b) => `${a.date} ${a.slot}`.localeCompare(`${b.date} ${b.slot}`)), [appointments]);
  const completed = appointments.filter((appointment) => appointment.status === 'completed').length;
  const recent = [...appointments].sort((a, b) => `${b.date} ${b.slot}`.localeCompare(`${a.date} ${a.slot}`)).slice(0, 3);
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  const searchDoctors = (event) => {
    event.preventDefault();
    const query = doctorQuery.trim();
    navigate(query ? `/doctors?q=${encodeURIComponent(query)}` : '/doctors');
  };

  return (
    <div className="page-stack dashboard-stack">
      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="eyebrow"><Icon name="spark" size={15} /> YOUR HEALTH, AT A GLANCE</span>
          <h1>Good to see you, {firstName}.</h1>
          <p>{doctorRole ? 'Here’s what’s happening with your patient appointments.' : 'A little more clarity for your next step in care.'}</p>
          <div className="welcome-actions">
            {doctorRole ? <Link to="/appointments" className="button button-white">Review appointments <Icon name="arrow" size={16} /></Link> : <Link to="/doctors" className="button button-white"><Icon name="doctor" size={17} /> Find a doctor</Link>}
            {!doctorRole && <Link to="/book" className="welcome-secondary">Book an appointment</Link>}
          </div>
        </div>
        <div className="welcome-illustration" aria-hidden="true">
          <span className="illustration-ring ring-one" /><span className="illustration-ring ring-two" />
          <div className="illustration-card"><Icon name="activity" size={38} /><span>Care that moves<br />with you.</span></div>
          <span className="illustration-spark"><Icon name="spark" size={22} /></span>
        </div>
      </section>

      {error && <div className="alert alert-error" role="alert">{error}<button className="alert-retry" onClick={() => window.location.reload()}>Reload</button></div>}

      {loading ? <Loading label="Preparing your dashboard" /> : <>
        {!doctorRole && <section className="dashboard-search-panel">
          <div className="dashboard-search-copy">
            <span className="eyebrow">DOCTOR DIRECTORY</span>
            <h2>Who would you like to see?</h2>
          </div>
          <form className="dashboard-search-form" onSubmit={searchDoctors}>
            <label className="search-field">
              <Icon name="search" size={19} />
              <input
                aria-label="Search doctors by name"
                placeholder="Search doctors by name"
                value={doctorQuery}
                onChange={(event) => setDoctorQuery(event.target.value)}
              />
            </label>
            <button type="submit" className="button button-primary">Search doctors <Icon name="arrow" size={16} /></button>
          </form>
        </section>}

        <section className="stats-grid" aria-label="Appointment summary">
          <article className="stat-card"><span className="stat-icon stat-blue"><Icon name="calendar" size={20} /></span><div><span>Total appointments</span><strong>{appointments.length}</strong><small>All time</small></div></article>
          <article className="stat-card"><span className="stat-icon stat-teal"><Icon name="clock" size={20} /></span><div><span>Upcoming</span><strong>{upcoming.length}</strong><small>Pending or confirmed</small></div></article>
          <article className="stat-card"><span className="stat-icon stat-purple"><Icon name="check" size={20} /></span><div><span>Completed</span><strong>{completed}</strong><small>Visits completed</small></div></article>
          {!doctorRole && <article className="stat-card"><span className="stat-icon stat-peach"><Icon name="users" size={20} /></span><div><span>Available doctors</span><strong>{doctors.length}</strong><small>In the directory</small></div></article>}
        </section>

        <div className="dashboard-columns">
          <section className="dashboard-section">
            <div className="section-heading"><div><span className="eyebrow">WHAT’S NEXT</span><h2>Upcoming appointments</h2></div><Link to="/appointments" className="text-link">View all <Icon name="arrow" size={15} /></Link></div>
            {upcoming.length ? <div className="appointment-list compact-list">{upcoming.slice(0, 2).map((item) => <AppointmentCard key={item._id} appointment={item} doctorRole={doctorRole} />)}</div> : (
              <EmptyState title="Nothing on your calendar" description={doctorRole ? 'New patient appointments will show up here.' : 'When you book a visit, you’ll find it here.'} action={!doctorRole ? <Link to="/doctors" className="text-link">Find a doctor <Icon name="arrow" size={15} /></Link> : null} />
            )}
          </section>
          <section className="dashboard-section recent-section">
            <div className="section-heading"><div><span className="eyebrow">YOUR ACTIVITY</span><h2>Recent appointments</h2></div><Link to="/appointments" className="text-link">History <Icon name="arrow" size={15} /></Link></div>
            {recent.length ? <div className="recent-list">{recent.map((item) => (
              <div className="recent-item" key={item._id}>
                <span className="recent-icon"><Icon name="calendar" size={17} /></span>
                <div><strong>{doctorRole ? item.patient?.name || 'Patient' : `Dr. ${item.doctor?.name || 'Unknown'}`}</strong><span>{item.date} · {item.slot}</span></div>
                <span className={`mini-status mini-${item.status}`} aria-label={item.status} title={item.status} />
              </div>
            ))}</div> : <p className="muted-copy">Your recent appointment activity will appear here.</p>}
          </section>
        </div>

        {!doctorRole && <section className="dashboard-section">
          <div className="section-heading"><div><span className="eyebrow">START HERE</span><h2>Meet our doctors</h2></div><Link to="/doctors" className="text-link">Browse directory <Icon name="arrow" size={15} /></Link></div>
          {doctors.length ? <div className="doctor-grid dashboard-doctors">{doctors.slice(0, 3).map((doctor) => <DoctorCard key={doctor._id} doctor={doctor} />)}</div> : <EmptyState title="No doctors in the directory yet" description="Doctors will appear here when available." />}
        </section>}
      </>}
    </div>
  );
}
