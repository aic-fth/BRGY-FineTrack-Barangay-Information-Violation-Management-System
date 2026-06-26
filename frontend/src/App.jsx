import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import OperationsCenter from './pages/OperationsCenter';
import ResidentDashboard from './pages/ResidentDashboard';
import StaffDashboard from './pages/StaffDashboard';
import CaptainDashboard from './pages/CaptainDashboard';
import Layout from './components/Layout';
import api from './utils/api';

function normalizeSession(payload) {
  if (!payload) return null;

  if (payload.token && payload.user) {
    return { ...payload.user, token: payload.token };
  }

  if (payload.token && payload.role) {
    return payload;
  }

  return null;
}

function decodeJwtPayload(token) {
  try {
    const encodedPayload = token.split('.')[1];
    return JSON.parse(atob(encodedPayload));
  } catch {
    return null;
  }
}

function isTokenExpired(token) {
  const decoded = decodeJwtPayload(token);
  if (!decoded || !decoded.exp) return true;
  return Date.now() >= decoded.exp * 1000;
}

function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const rawUser = localStorage.getItem('authUser');

    if (!token) {
      setSession(null);
      return;
    }

    // Check if token is expired
    if (isTokenExpired(token)) {
      localStorage.removeItem('token');
      localStorage.removeItem('authUser');
      setSession(null);
      return;
    }

    const decoded = decodeJwtPayload(token);
    if (!decoded) {
      localStorage.removeItem('token');
      localStorage.removeItem('authUser');
      setSession(null);
      return;
    }

    // Setup auth error listener
    const handleAuthError = () => {
      setSession(null);
    };
    window.addEventListener('auth_error', handleAuthError);

    // Optimistically load from local storage
    if (rawUser) {
      try {
        const parsedUser = JSON.parse(rawUser);
        setSession({ ...parsedUser, token, role: parsedUser.role || decoded.role, user_id: parsedUser.id || decoded.user_id });
      } catch {
        localStorage.removeItem('authUser');
      }
    } else {
      setSession({ token, role: decoded.role, user_id: decoded.user_id, username: decoded.username || 'User', full_name: decoded.full_name || '' });
    }

    // Validate and fetch latest profile from backend
    api.get('/auth/me').then(res => {
      const user = res.data;
      const verifiedSession = {
        token,
        id: user.id || user.user_id,
        user_id: user.id || user.user_id,
        username: user.username,
        full_name: user.full_name || '',
        contact_no: user.contact_no || '',
        address: user.address || '',
        role: user.role,
        entity_id: user.entity_id
      };
      localStorage.setItem('authUser', JSON.stringify(verifiedSession));
      setSession(verifiedSession);
    }).catch(err => {
      // If validation fails (e.g. token revoked, user deleted), the interceptor will emit auth_error
      console.warn('Session validation failed on mount.');
    });

    return () => window.removeEventListener('auth_error', handleAuthError);
  }, []);

  const updateUser = (payload) => {
    const normalized = normalizeSession(payload);

    if (normalized) {
      localStorage.setItem('token', normalized.token);
      localStorage.setItem('authUser', JSON.stringify({
        id: normalized.id || normalized.user_id,
        username: normalized.username,
        full_name: normalized.full_name || '',
        contact_no: normalized.contact_no || '',
        address: normalized.address || '',
        role: normalized.role,
        entity_id: normalized.entity_id
      }));
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('authUser');
    }

    setSession(normalized);
  };

  const onLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('authUser');
    setSession(null);
  };

  return (
    <Router>
      <div className="min-h-screen bg-white">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={!session ? <Login updateUser={updateUser} /> : <Navigate to={session?.role === 'resident' ? '/my-records' : '/dashboard'} />} />
          <Route path="/register" element={!session ? <Register updateUser={updateUser} /> : <Navigate to={session?.role === 'resident' ? '/my-records' : '/dashboard'} />} />
<Route
            path="/dashboard"
            element={
              session ? (
                session.role === 'resident' ? (
                  <Navigate to="/my-records" />                ) : session.role === 'tanod' ? (
                  <Navigate to="/staff-dashboard" />
                ) : session.role === 'captain' ? (
                  <Navigate to="/captain-dashboard" />                ) : (
                  <Navigate to="/" />
                )
              ) : (
                <Navigate to="/" />
              )
            }
          />
          {/* Staff/Tanod Dashboard */}
          <Route
            path="/staff-dashboard"
            element={
              session && session.role === 'tanod' ? (
                <ProtectedRoute>
                  <StaffDashboard user={session} updateUser={updateUser} onLogout={onLogout} />
                </ProtectedRoute>
              ) : (
                <Navigate to="/dashboard" />
              )
            }
          />
          {/* Captain Dashboard */}
          <Route
            path="/captain-dashboard"
            element={
              session && session.role === 'captain' ? (
                <ProtectedRoute>
                  <CaptainDashboard user={session} updateUser={updateUser} onLogout={onLogout} />
                </ProtectedRoute>
              ) : (
                <Navigate to="/dashboard" />
              )
            }
          />
          {/* Operations Center - For Captain and Tanod (Staff) */}
          <Route
            path="/operations"
            element={
              session && (session.role === 'captain' || session.role === 'tanod') ? (
                <ProtectedRoute>
                  <Layout user={session} updateUser={updateUser}>
                    <OperationsCenter user={session} />
                  </Layout>
                </ProtectedRoute>
              ) : (
                <Navigate to="/dashboard" />
              )
            }
          />
          {/* Resident Dashboard - For Residents */}
          <Route
            path="/my-records"
            element={
              session && session.role === 'resident' ? (
                <ProtectedRoute>
                  <ResidentDashboard user={session} updateUser={updateUser} onLogout={onLogout} />
                </ProtectedRoute>
              ) : (
                <Navigate to="/dashboard" />
              )
            }
          />
          <Route path="*" element={<Navigate to={session ? '/dashboard' : '/'} />} />
        </Routes>
      </div>
    </Router>
  );
}

function ProtectedRoute({ children }) {
  return children;
}

export default App;

