import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import Icon from '../components/Icon';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';

function localDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

export default function BookAppointment() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const doctorId = searchParams.get('doctor') || '';
  const [doctors, setDoctors] = useState([]);
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState('');
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const selectedDoctor = useMemo(() => doctors.find((doctor) => doctor._id === doctorId), [doctorId, doctors]);

  useEffect(() => {
    let active = true;
    api.get('/doctors')
      .then(({ data }) => { if (active) setDoctors(Array.isArray(data) ? data : []); })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Doctors could not be loaded.'); })
      .finally(() => { if (active) setLoadingDoctors(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setSlot('');
    setSlots([]);
    if (!doctorId || !date) {
      setLoadingSlots(false);
      return undefined;
    }
    let active = true;
    setLoadingSlots(true);
    setError('');
    api.get(`/doctors/${doctorId}/slots`, { params: { date } })
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error('The availability response was not in the expected format.');
        if (active) setSlots(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || requestError.message || 'Available time slots could not be loaded.');
      })
      .finally(() => { if (active) setLoadingSlots(false); });
    return () => { active = false; };
  }, [doctorId, date]);

  const book = async (event) => {
    event.preventDefault();
    if (!doctorId || !date || !slot || !reason.trim() || !user?.phone) {
      setError(!user?.phone ? 'Add a phone number to your profile before booking an appointment.' : 'Complete all required booking details.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await api.post('/appointments', {
        doctor: doctorId,
        date,
        slot,
        reason: reason.trim()
      });
      window.dispatchEvent(new Event('appointments:updated'));
      setSuccess(true);
      setSlot('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Your appointment could not be booked. Please try again.');
      if (requestError.response?.status === 409) {
        api.get(`/doctors/${doctorId}/slots`, { params: { date } })
          .then(({ data }) => setSlots(Array.isArray(data) ? data : []))
          .catch((refreshError) => setError(refreshError.response?.data?.message || 'The latest availability could not be loaded.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingDoctors) return <Loading label="Loading doctors" />;

  if (!doctors.length) {
    return (
      <div className="page-stack narrow-page">
        <header className="page-heading">
          <div>
            <span className="eyebrow">PLAN YOUR VISIT</span>
            <h1>Book an appointment</h1>
            <p>Choose a doctor from the MediBook directory to continue.</p>
          </div>
          <Link to="/doctors" className="text-link"><Icon name="arrow" size={16} /> Browse doctors</Link>
        </header>
        <section className="panel">
          <div className="alert alert-warning" role="status">
            {error || 'No doctor accounts are currently stored in the database. Add verified doctor accounts, or run npm run seed:demo-doctors in the backend project to create fictional test doctors.'}
          </div>
          <p className="field-hint">Test profiles are labelled DEMO and are not real healthcare providers.</p>
          <Link to="/doctors" className="button button-outline">Return to doctor directory</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="page-stack narrow-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">PLAN YOUR VISIT</span>
          <h1>Book an appointment</h1>
          <p>Choose your doctor, a date, and an available time.</p>
        </div>
        <Link to="/doctors" className="text-link"><Icon name="arrow" size={16} /> Browse doctors</Link>
      </header>

      {success ? (
        <section className="confirmation-card">
          <div className="confirmation-icon"><Icon name="check" size={27} /></div>
          <span className="eyebrow">BOOKING RECEIVED</span>
          <h2>{selectedDoctor?.isDemo ? 'Your demo appointment request is in.' : 'Your appointment request is in.'}</h2>
          <p>{selectedDoctor ? `Your request with Dr. ${selectedDoctor.name} has been sent.` : 'Your appointment request has been sent.'} {selectedDoctor?.isDemo ? 'This is a demo booking for testing only.' : ''} You can review its status from your appointments.</p>
          <div className="confirmation-actions">
            <Link to="/appointments" className="button button-primary">View appointments <Icon name="arrow" size={16} /></Link>
            <button className="button button-outline" onClick={() => { setSuccess(false); setDate(''); setReason(''); setSearchParams({}); }}>Book another</button>
          </div>
        </section>
      ) : (
        <form className="booking-form panel" onSubmit={book}>
          <div className="booking-step"><span>01</span><div><h2>Choose your doctor</h2><p>Select from the doctors listed on MediBook.</p></div></div>
          <label className="field-label">Doctor
            <select required value={doctorId} onChange={(event) => { setSearchParams(event.target.value ? { doctor: event.target.value } : {}); setDate(''); setError(''); }}>
              <option value="">Select a doctor</option>
              {doctors.map((doctor) => <option key={doctor._id} value={doctor._id}>Dr. {doctor.name}{doctor.specialization ? ` · ${doctor.specialization}` : ''}</option>)}
            </select>
          </label>
          {selectedDoctor && <div className="selected-doctor">
            <span className="doctor-avatar doctor-avatar-small">{selectedDoctor.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
            <div>
              <strong>Dr. {selectedDoctor.name}</strong>
              <span>{selectedDoctor.specialization || 'Specialization not provided'} · {selectedDoctor.experience ?? '—'} years experience · {selectedDoctor.fee != null ? `₹${selectedDoctor.fee} consultation` : 'Fee not listed'}</span>
              <span>{selectedDoctor.isDemo ? 'Demo contact only — fictional profile' : (selectedDoctor.phone || 'Contact details available through clinic')}</span>
              <span>{selectedDoctor.availability?.length ? selectedDoctor.availability.map((item) => `${item.day} ${item.startTime}–${item.endTime}`).join(' · ') : 'Appointment hours shown in available slots below'}</span>
            </div>
          </div>}
          {selectedDoctor?.isDemo && <div className="alert alert-warning" role="note">Demo doctor: this appointment is for testing only and is not a real medical visit.</div>}

          <div className="booking-divider" />
          <div className="booking-step"><span>02</span><div><h2>Select a time</h2><p>Open slots are fetched from the doctor’s schedule for the selected date.</p></div></div>
          <label className="field-label">Appointment date
            <input type="date" value={date} min={localDate()} onChange={(event) => { setDate(event.target.value); setError(''); }} required disabled={!doctorId} />
          </label>
          {!doctorId && <p className="field-hint">Choose a doctor first to see available times.</p>}
          {loadingSlots && <Loading label="Checking available slots" />}
          {date && !loadingSlots && (
            <div className="slot-section">
              <span className="field-label">Available time slots</span>
              {slots.length ? <div className="slot-grid">
                {slots.map((availableSlot) => <button type="button" className={`slot-option${slot === availableSlot ? ' selected' : ''}`} key={availableSlot} onClick={() => setSlot(availableSlot)}>
                  <Icon name="clock" size={15} />{availableSlot}
                </button>)}
              </div> : <div className="inline-empty"><Icon name="clock" size={18} /> No available slots for this date. Please choose another day.</div>}
            </div>
          )}

          <div className="booking-divider" />
          <div className="booking-step"><span>03</span><div><h2>Tell us what you need</h2><p>Share a brief reason to help prepare for your visit.</p></div></div>
          <label className="field-label">Reason for appointment
            <textarea rows="4" maxLength="1000" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="A short note about your visit" required />
            <span className="field-hint">{reason.length}/1000 characters</span>
          </label>
          {!user?.phone && <div className="alert alert-warning">A contact number is required to book. <Link to="/profile">Review your profile</Link>.</div>}
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <button type="submit" className="button button-primary booking-submit" disabled={submitting || loadingSlots || !slots.includes(slot)}>
            {submitting ? <><span className="button-spinner" /> Confirming…</> : <>Confirm appointment <Icon name="arrow" size={17} /></>}
          </button>
          <p className="booking-footnote"><Icon name="shield" size={15} /> Your booking is sent securely. The appointment may require confirmation.</p>
        </form>
      )}
    </div>
  );
}
