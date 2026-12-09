import { useNavigate } from 'react-router-dom';
import Icon from './Icon';

function scheduleText(availability) {
  if (!availability?.length) return 'Daily appointment slots';
  return availability.map((item) => `${item.day}: ${item.startTime}–${item.endTime}`).join(' · ');
}

export default function DoctorCard({ doctor, availability }) {
  const navigate = useNavigate();
  const initials = (doctor.name || 'D')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="doctor-card">
      <div className="doctor-card-top">
        <div className="doctor-avatar" aria-hidden="true">{initials}</div>
        <div className="doctor-main">
          <h3>Dr. {doctor.name}</h3>
          <p>{doctor.specialization || 'Specialization not provided'}</p>
        </div>
        {doctor.isDemo && <span className="demo-pill">DEMO</span>}
        {availability && <span className={`availability-pill ${availability.available ? 'is-available' : 'is-unavailable'}`}>
          <span />{availability.available ? 'Available' : 'No slots'}
        </span>}
      </div>
      <div className="doctor-facts">
        <div><Icon name="activity" size={17} /><span><strong>{doctor.experience ?? '—'}</strong> years experience</span></div>
        <div><span className="currency-sign">₹</span><span>Consultation fee <strong>{doctor.fee != null ? `₹${doctor.fee}` : 'Not provided'}</strong></span></div>
        <div><Icon name="phone" size={16} /><span>{doctor.isDemo ? 'Demo contact only' : (doctor.phone || 'Contact via clinic')}</span></div>
        <div><Icon name="clock" size={16} /><span>{scheduleText(doctor.availability)}</span></div>
        {doctor.clinicAddress && <div><Icon name="map-pin" size={16} /><span>{doctor.clinicAddress}</span></div>}
      </div>
      {doctor.isDemo && <p className="field-hint">Fictional test profile · not a real healthcare provider</p>}
      <button
        className="button button-primary doctor-book"
        onClick={() => navigate(`/book?doctor=${encodeURIComponent(doctor._id)}`)}
      >
        Book appointment <Icon name="arrow" size={16} />
      </button>
    </article>
  );
}
