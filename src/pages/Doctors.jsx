import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import DoctorCard from '../components/DoctorCard';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import Loading from '../components/Loading';
import demoDoctors from '../data/demoDoctors';

function localDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

export default function Doctors() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [doctors, setDoctors] = useState([]);
  const [query, setQuery] = useState(initialQuery);
  const [search, setSearch] = useState(initialQuery);
  const [specialization, setSpecialization] = useState('');
  const [sort, setSort] = useState('default');
  const [availabilityFilter, setAvailabilityFilter] = useState(false);
  const [date, setDate] = useState('');
  const [availability, setAvailability] = useState({});
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get('/doctors', { params: search ? { q: search } : {} })
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error('The doctor directory response was not in the expected format.');
        if (active) setDoctors(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Doctors could not be loaded. Please try again.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search]);

  useEffect(() => {
    if (!availabilityFilter || !date || doctors.length === 0) {
      setAvailability({});
      setAvailabilityLoading(false);
      return undefined;
    }

    let active = true;
    setAvailabilityLoading(true);
    setError('');
    Promise.all(doctors.map(async (doctor) => {
      const { data } = await api.get(`/doctors/${doctor._id}/slots`, { params: { date } });
      if (!Array.isArray(data)) throw new Error('The availability response was not in the expected format.');
      return [doctor._id, { available: data.length > 0, slots: data.length }];
    }))
      .then((results) => {
        if (active) setAvailability(Object.fromEntries(results));
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || requestError.message || 'Doctor availability could not be checked.');
      })
      .finally(() => { if (active) setAvailabilityLoading(false); });
    return () => { active = false; };
  }, [availabilityFilter, date, doctors]);

  const specializations = useMemo(
    () => [...new Set(doctors.map((doctor) => doctor.specialization).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [doctors]
  );

  const visibleDoctors = useMemo(() => {
    let result = doctors.filter((doctor) => !specialization || doctor.specialization === specialization);
    if (availabilityFilter && date) {
      result = result.filter((doctor) => availability[doctor._id]?.available);
    }
    if (sort === 'experience') result = [...result].sort((a, b) => (b.experience || 0) - (a.experience || 0));
    if (sort === 'fee') result = [...result].sort((a, b) => {
      if (a.fee == null && b.fee == null) return 0;
      if (a.fee == null) return 1;
      if (b.fee == null) return -1;
      return a.fee - b.fee;
    });
    return result;
  }, [availability, availabilityFilter, date, doctors, sort, specialization]);
  const showDemoDoctors = !loading && doctors.length === 0 && !search && !specialization && !availabilityFilter;
  const doctorResults = showDemoDoctors ? demoDoctors : visibleDoctors;

  const handleSearch = (event) => {
    event.preventDefault();
    setError('');
    setSearch(query.trim());
  };

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <span className="eyebrow">YOUR CARE TEAM</span>
          <h1>Find a doctor</h1>
          <p>Browse the doctors available through MediBook and book your next visit.</p>
        </div>
        <Link className="button button-outline" to="/appointments"><Icon name="calendar" size={17} /> My appointments</Link>
      </header>

      <form className="directory-toolbar" onSubmit={handleSearch}>
        <label className="search-field">
          <Icon name="search" size={19} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search doctors by name" aria-label="Search doctors by name" />
          {query && <button type="button" className="clear-search" onClick={() => { setQuery(''); setSearch(''); }}>Clear</button>}
        </label>
        <button className="button button-primary search-submit" type="submit">Search</button>
        <label className="filter-field">
          <span>Specialty</span>
          <select value={specialization} onChange={(event) => setSpecialization(event.target.value)}>
            <option value="">All specialties</option>
            {specializations.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span>Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="default">Recommended</option>
            <option value="experience">Experience</option>
            <option value="fee">Consultation fee</option>
          </select>
        </label>
      </form>

      <div className="availability-filter">
        <label className="toggle-label">
          <input type="checkbox" checked={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.checked)} />
          <span className="toggle-track"><span /></span>
          <span>Check availability for a date</span>
        </label>
        {availabilityFilter && <label className="date-filter">Appointment date
          <input type="date" min={localDate()} value={date} onChange={(event) => setDate(event.target.value)} />
        </label>}
        {availabilityLoading && <span className="availability-loading"><span className="spinner spinner-small" /> Checking open slots…</span>}
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {doctors.some((doctor) => doctor.isDemo) && !showDemoDoctors && (
        <div className="alert alert-warning demo-disclaimer" role="note">Demo doctors can be booked for testing. These are sample accounts, not real healthcare providers.</div>
      )}
      <div className="results-caption">
        <strong>{loading ? 'Finding doctors…' : showDemoDoctors ? 'Demo profiles' : `${doctorResults.length} ${doctorResults.length === 1 ? 'doctor' : 'doctors'}`}</strong>
        {availabilityFilter && date && !availabilityLoading && <span>with open time slots on {new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>}
      </div>

      {loading ? <div className="doctor-grid"><div className="skeleton-card" /><div className="skeleton-card" /><div className="skeleton-card" /></div> : showDemoDoctors ? (
        <>
          <div className="alert alert-warning demo-disclaimer" role="note">
            These sample profiles are not real doctors and cannot be booked yet. To enable demo bookings, run <code>npm run seed:demo-doctors</code> from the backend folder.
          </div>
          <div className="doctor-grid">
            {demoDoctors.map((doctor) => <DoctorCard key={doctor._id} doctor={doctor} demoOnly />)}
          </div>
        </>
      ) : visibleDoctors.length ? (
        <div className="doctor-grid">
          {visibleDoctors.map((doctor) => <DoctorCard key={doctor._id} doctor={doctor} availability={availabilityFilter && date ? availability[doctor._id] : null} />)}
        </div>
      ) : (
        <EmptyState
          title={availabilityFilter && date ? 'No open slots found' : 'No doctors found'}
          description={availabilityFilter && !date ? 'Choose an appointment date to check which doctors have open time slots.' : 'Try a different search or adjust your selected specialty and filters.'}
          action={search || specialization || availabilityFilter ? <button className="button button-outline" onClick={() => { setQuery(''); setSearch(''); setSpecialization(''); setAvailabilityFilter(false); setDate(''); }}>Clear filters</button> : null}
        />
      )}
    </div>
  );
}
