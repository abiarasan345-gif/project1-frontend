import Icon from './Icon';
import StatusBadge from './StatusBadge';

function formattedDate(value) {
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AppointmentCard({ appointment, doctorRole = false, onStatusChange }) {
  const counterparty = doctorRole ? appointment.patient : appointment.doctor;
  const name = counterparty?.name || 'Unknown';

  return (
    <article className="appointment-card">
      <div className="appointment-date">
        <span>{formattedDate(appointment.date)}</span>
        <strong><Icon name="clock" size={15} /> {appointment.slot}</strong>
      </div>
      <div className="appointment-details">
        <h3>{doctorRole ? name : `Dr. ${name}`}</h3>
        <p>{doctorRole ? 'Patient appointment' : (appointment.doctor?.specialization || 'Doctor')}</p>
        {appointment.reason && <p className="appointment-reason">{appointment.reason}</p>}
      </div>
      <div className="appointment-meta">
        <StatusBadge status={appointment.status} />
        {onStatusChange && (
          <div className="appointment-actions">
            {doctorRole && appointment.status === 'pending' && (
              <>
                <button className="button button-small button-primary" onClick={() => onStatusChange('confirmed')}>Confirm</button>
                <button className="button button-small button-quiet" onClick={() => onStatusChange('rejected')}>Decline</button>
              </>
            )}
            {['pending', 'confirmed'].includes(appointment.status) && (
              <button className="button button-small button-quiet" onClick={() => onStatusChange('cancelled')}>Cancel</button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
