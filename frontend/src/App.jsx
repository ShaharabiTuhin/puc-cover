import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import BroadcastBanner from './components/BroadcastBanner';
import Landing from './pages/Landing';
import Create from './pages/Create';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import SetNewPassword from './pages/SetNewPassword';
import Register from './pages/Register';
import Profile from './pages/Profile';
import History from './pages/History';
import Admin from './pages/Admin';
import Requests from './pages/Requests';
import { AuthProvider, useAuth } from './lib/auth';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="py-16 text-center text-slate-500">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="py-16 text-center text-slate-500">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col">
          <Header />
          <BroadcastBanner />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/create" element={<Create />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/set-new-password" element={<SetNewPassword />} />
              <Route
                path="/profile"
                element={
                  <Protected>
                    <Profile />
                  </Protected>
                }
              />
              <Route
                path="/history"
                element={
                  <Protected>
                    <History />
                  </Protected>
                }
              />
              <Route
                path="/requests"
                element={
                  <Protected>
                    <Requests />
                  </Protected>
                }
              />
              <Route
                path="/admin"
                element={
                  <AdminOnly>
                    <Admin />
                  </AdminOnly>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
