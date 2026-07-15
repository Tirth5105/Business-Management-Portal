// Similar to ProtectedRoute, but also checks the user's role. Non-admins
// who somehow navigate to an admin-only URL directly get bounced back to
// the Dashboard instead of seeing the page — this is the frontend's
// half of the protection; the backend enforces the same rule
// independently, so this isn't the only thing standing in their way.

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="page-loading">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default AdminRoute;
