import { useEffect, useState } from 'react';
import api from '../api';
import Icon from '../components/Icon';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/auth/me')
      .then(({ data }) => {
        if (active && data.user) {
          setProfile(data.user);
          localStorage.setItem('user', JSON.stringify(data.user));
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Profile details could not be loaded.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div><span className="eyebrow">ACCOUNT DETAILS</span><h1>My profile</h1><p>Your personal information and MediBook account details.</p></div>
      </header>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading ? <Loading label="Loading your profile" /> : profile && (
        <div className="profile-layout">
          <section className="profile-summary panel">
            <span className="profile-avatar profile-avatar-large">{(profile.name || 'U').trim().charAt(0).toUpperCase()}</span>
            <h2>{profile.name}</h2>
            <span className="role-label">{profile.role === 'doctor' ? 'Doctor' : 'Patient'}</span>
            <p>Your MediBook profile</p>
            <span className="profile-shield"><Icon name="shield" size={16} /> Account protected</span>
          </section>
          <section className="profile-details panel">
            <div className="section-heading"><div><span className="eyebrow">PERSONAL INFORMATION</span><h2>Profile information</h2></div></div>
            <div className="profile-fields">
              <div className="profile-field"><span>Full name</span><strong>{profile.name || 'Not provided'}</strong></div>
              <div className="profile-field"><span>Email address</span><strong>{profile.email || 'Not provided'}</strong></div>
              <div className="profile-field"><span>Contact number</span><strong>{profile.phone || 'Not provided'}</strong></div>
              <div className="profile-field"><span>Account type</span><strong>{profile.role === 'doctor' ? 'Doctor' : 'Patient'}</strong></div>
              {profile.role === 'doctor' && <>
                <div className="profile-field"><span>Specialization</span><strong>{profile.specialization || 'Not provided'}</strong></div>
                <div className="profile-field"><span>Experience</span><strong>{profile.experience ? `${profile.experience} years` : 'Not provided'}</strong></div>
                <div className="profile-field"><span>Consultation fee</span><strong>{profile.fee ? `₹${profile.fee}` : 'Not provided'}</strong></div>
                <div className="profile-field"><span>Clinic address</span><strong>{profile.clinicAddress || 'Not provided'}</strong></div>
              </>}
            </div>
            <div className="profile-note"><Icon name="activity" size={18} /><p>Profile editing isn’t available in the current account API. Contact your administrator if these details need to be changed.</p></div>
          </section>
        </div>
      )}
    </div>
  );
}
