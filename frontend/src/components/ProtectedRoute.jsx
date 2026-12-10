import React from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-box">
        Checking authentication...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    return (
      <section style={{ padding: '60px 10%', textAlign: 'center' }}>
        <div className="empty-state" style={{ maxWidth: '540px', margin: '0 auto' }}>
          <h3>Access Denied</h3>
          <p>
            This page requires <strong>{roles.join(' or ')}</strong> access. Your current account
            is registered as <strong>{user.role}</strong>.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/dashboard" className="btn-primary" style={{ margin: 0 }}>
              Go to Dashboard
            </Link>
            <Link to="/trips" className="btn-secondary" style={{ margin: 0 }}>
              Browse Trips
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return children;
}
