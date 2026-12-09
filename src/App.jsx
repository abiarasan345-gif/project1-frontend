import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Appointments from './pages/Appointments';
import Auth from './pages/Auth';
import BookAppointment from './pages/BookAppointment';
import Dashboard from './pages/Dashboard';
import Doctors from './pages/Doctors';
import Profile from './pages/Profile';
import AppShell from './components/AppShell';
import Loading from './components/Loading';

function Protected({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <Loading fullPage label="Restoring your session" />;
  return user ? children : <Navigate to="/login" replace />;
}

function PublicOnly({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <Loading fullPage label="Restoring your session" />;
  return user ? <Navigate to="/" replace /> : children;
}

function PrivatePage({ children }) {
  return (
    <Protected>
      <AppShell>{children}</AppShell>
    </Protected>
  );
}

function PatientPage({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <Loading fullPage label="Restoring your session" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'patient') return <Navigate to="/appointments" replace />;
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><Auth mode="login" /></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><Auth mode="register" /></PublicOnly>} />
      <Route path="/" element={<PrivatePage><Dashboard /></PrivatePage>} />
      <Route path="/doctors" element={<PatientPage><Doctors /></PatientPage>} />
      <Route path="/book" element={<PatientPage><BookAppointment /></PatientPage>} />
      <Route path="/appointments" element={<PrivatePage><Appointments /></PrivatePage>} />
      <Route path="/profile" element={<PrivatePage><Profile /></PrivatePage>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
