import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import VerificationCenter from './pages/VerificationCenter';
import Owners from './pages/Owners';
import Doctors from './pages/Doctors';
import DoctorProfile from './pages/DoctorProfile';
import OwnerProfile from './pages/OwnerProfile';
import Cattles from './pages/Cattles';
import CattleProfile from './pages/CattleProfile';
import AdminProfile from './pages/AdminProfile';
import AppointmentDetails from './pages/AppointmentDetails';
import Settings from './pages/Settings';
import Login from './pages/Login';
import { AuthProvider, AuthContext } from './contexts/AuthContext';
import { useContext } from 'react';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useContext(AuthContext);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="verification" element={<VerificationCenter />} />
          <Route path="owners" element={<Owners />} />
          <Route path="owners/:id" element={<OwnerProfile />} />
          <Route path="doctors" element={<Doctors />} />
          <Route path="doctors/:id" element={<DoctorProfile />} />
          <Route path="cattles" element={<Cattles />} />
          <Route path="cattles/:id" element={<CattleProfile />} />
          <Route path="profile" element={<AdminProfile />} />
          <Route path="appointments/:id" element={<AppointmentDetails />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
