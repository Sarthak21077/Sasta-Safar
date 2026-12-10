import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, unreadCount, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = (e) => {
    e.preventDefault();
    if (window.confirm('Are you sure you want to log out of Sasta Safar?')) {
      logout();
      navigate('/');
    }
  };

  return (
    <header>
      <Link to="/" className="logo">
        Sasta Safar
      </Link>

      <nav id="mainNav">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          Home
        </NavLink>
        <NavLink to="/about" className={({ isActive }) => (isActive ? 'active' : '')}>
          About
        </NavLink>
        <NavLink to="/trips" className={({ isActive }) => (isActive ? 'active' : '')}>
          Trips
        </NavLink>
        {user?.role === 'driver' && (
          <NavLink to="/post-ride" className={({ isActive }) => (isActive ? 'active' : '')}>
            Post Ride
          </NavLink>
        )}
        <NavLink to="/how-it-works" className={({ isActive }) => (isActive ? 'active' : '')}>
          How It Works
        </NavLink>
        <NavLink to="/safety" className={({ isActive }) => (isActive ? 'active' : '')}>
          Safety
        </NavLink>
        <NavLink
          to="/dashboard"
          id="navDashboard"
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          Dashboard
          <span
            id="notifBadge"
            className={`notif-badge ${unreadCount > 0 ? '' : 'hidden'}`}
          >
            {unreadCount}
          </span>
        </NavLink>

        {user?.role === 'admin' && (
          <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
            Admin
          </NavLink>
        )}

        {user ? (
          <>
            <NavLink
              to="/profile"
              id="userGreeting"
              className={({ isActive }) => `user-greeting ${isActive ? 'active' : ''}`}
              title="View & Edit Profile"
            >
              👤 Hi, {user.name}
            </NavLink>
            <button
              type="button"
              id="logoutBtn"
              className="logout-link"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" id="navLogin" className={({ isActive }) => (isActive ? 'active' : '')}>
              Login
            </NavLink>
            <NavLink to="/signup" id="navSignup" className="signup">
              Sign Up
            </NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
