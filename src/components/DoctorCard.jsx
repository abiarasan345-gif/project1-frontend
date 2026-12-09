import { useNavigate } from 'react-router-dom';
import Icon from './Icon';

export default function DoctorCard({ doctor, availability, demoOnly = false }) {
  const navigate = useNavigate();
  const isDemo = demoOnly || doctor.isDemo === true;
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
          <h3>{demoOnly ? doctor.name : `Dr. ${doctor.name}`}</h3>
          <p>{doctor.specialization || 'Specialization not provided'}</p>
        </div>
        {isDemo && <span className="demo-pill">DEMO</span>}
        {availability && <span className={`availability-pill ${availability.available ? 'is-available' : 'is-unavailable'}`}>
          <span />{availability.available ? 'Available' : 'No slots'}
        </span>}
      </div>
      <div className="doctor-facts">
        <div><Icon name="activity" size={17} /><span>{doctor.experience != null ? <><strong>{doctor.experience}</strong> years experience</> : 'Experience not provided'}</span></div>
        <div><span className="currency-sign">₹</span><span>Consultation fee <strong>{doctor.fee != null ? doctor.fee : 'Not provided'}</strong></span></div>
      </div>
      {demoOnly
        ? <div className="demo-book-note">Run the backend demo seed to book</div>
        : <button
          className="button button-primary doctor-book"
          onClick={() => navigate(`/book?doctor=${encodeURIComponent(doctor._id)}`)}
        >
          {doctor.isDemo ? 'Book demo appointment' : 'Book appointment'} <Icon name="arrow" size={16} />
        </button>}
    </article>
  );
}
