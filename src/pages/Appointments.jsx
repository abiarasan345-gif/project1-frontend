import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import AppointmentCard from '../components/AppointmentCard';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';

function localDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

export default function Appointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api.get('/appointments/mine')
      .then(({ data }) => setAppointments(Array.isArray(data) ? data : []))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Your appointments could not be loaded.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    if (filter === 'upcoming') return appointments.filter((item) => item.date >= localDate() && ['pending', 'confirmed'].includes(item.status));
    if (filter === 'history') return appointments.filter((item) => item.date < localDate() || ['completed', 'rejected', 'cancelled'].includes(item.status));
    return appointments;
  }, [appointments, filter]);

  const changeStatus = async (appointment, status) => {
    if (status === 'cancelled' && !window.confirm('Cancel this appointment?')) return;
    setError('');
    try {
      await api.patch(`/appointments/${appointment._id}/status`, { status });
      window.dispatchEvent(new Event('appointments:updated'));
      load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The appointment status could not be updated.');
    }
  };

  const doctorRole = user?.role === 'doctor';

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <span className="eyebrow">APPOINTMENT CENTER</span>
          <h1>{doctorRole ? 'Patient appointments' : 'My appointments'}</h1>
          <p>{doctorRole ? 'Review and manage appointments from your patients.' : 'Keep track of your upcoming visits and appointment history.'}</p>
        </div>
        {!doctorRole && <Link to="/book" className="button button-primary"><Icon name="plus" size={17} /> Book a visit</Link>}
      </header>

      <div className="appointment-toolbar">
        <div className="tabs" role="tablist" aria-label="Appointment filter">
          {[['all', 'All appointments'], ['upcoming', 'Upcoming'], ['history', 'History']].map(([value, label]) => (
            <button key={value} role="tab" aria-selected={filter === value} className={filter === value ? 'tab active' : 'tab'} onClick={() => setFilter(value)}>{label}</button>
          ))}
        </div>
        <span className="appointment-count"><Icon name="calendar" size={16} /> {filtered.length} {filtered.length === 1 ? 'appointment' : 'appointments'}</span>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}<button className="alert-retry" onClick={load}>Try again</button></div>}
      {loading ? <Loading label="Loading appointments" /> : filtered.length ? (
        <div className="appointment-list">
          {filtered.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointment={appointment}
              doctorRole={doctorRole}
              onStatusChange={(status) => changeStatus(appointment, status)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={filter === 'history' ? 'No appointment history' : filter === 'upcoming' ? 'Nothing coming up' : 'No appointments yet'}
          description={filter === 'history' ? 'Completed, cancelled, and declined visits will appear here.' : doctorRole ? 'When patients book with you, their appointments will appear here.' : 'Book an appointment with a doctor to get started.'}
          action={!doctorRole && filter !== 'history' ? <Link to="/doctors" className="button button-primary">Find a doctor <Icon name="arrow" size={16} /></Link> : null}
        />
      )}
    </div>
  );
}
