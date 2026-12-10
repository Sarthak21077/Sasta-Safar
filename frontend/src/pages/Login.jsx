import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/auth.css';

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const remembered = localStorage.getItem('sastaSafarRememberedEmail');
    if (remembered) {
      setIdentifier(remembered);
      setRememberMe(true);
    }
  }, []);

  useEffect(() => {
    if (user) {
      const dest = location.state?.from || (user.role === 'admin' ? '/admin' : '/dashboard');
      navigate(dest, { replace: true });
    }
  }, [user, navigate, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ text: '', type: '' });

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setMessage({ text: 'Please enter your email or 10-digit mobile number.', type: 'error' });
      return;
    }

    const isPhone = /^[0-9]{10}$/.test(trimmedId);
    const isEmail = /^\S+@\S+\.\S+$/.test(trimmedId);
    if (!isPhone && !isEmail) {
      setMessage({ text: 'Please enter a valid email address or 10-digit mobile number.', type: 'error' });
      return;
    }

    if (!password) {
      setMessage({ text: 'Please enter your password.', type: 'error' });
      return;
    }

    if (password.length < 6) {
      setMessage({ text: 'Password must be at least 6 characters.', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await login(trimmedId, password);

      if (rememberMe) {
        localStorage.setItem('sastaSafarRememberedEmail', trimmedId);
      } else {
        localStorage.removeItem('sastaSafarRememberedEmail');
      }

      setMessage({ text: 'Login successful! Redirecting...', type: 'success' });

      const redirectTarget =
        location.state?.from || (data.user.role === 'admin' ? '/admin' : '/dashboard');
      setTimeout(() => {
        navigate(redirectTarget, { replace: true });
      }, 400);
    } catch (err) {
      setMessage({
        text: err.response?.data?.message || 'Login failed. Please check your credentials.',
        type: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    setMessage({
      text: 'Password reset emails are not enabled in this local environment. Please contact the administrator or register a new account.',
      type: 'error'
    });
  };

  return (
    <div className="auth-page">
      <div className="login-container">
        <div className="login-box">
          <h1>Sasta Safar</h1>
          <p className="tagline">Travel Smart. Travel Together.</p>
          <h2>Login</h2>

          {message.text && (
            <div id="loginMessage" className={`message-box ${message.type}`}>
              {message.text}
            </div>
          )}

          <form id="loginForm" onSubmit={handleSubmit}>
            <label htmlFor="loginEmail">Email or Mobile Number</label>
            <input
              type="text"
              id="loginEmail"
              placeholder="Enter email or 10-digit mobile"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />

            <label htmlFor="loginPassword">Password</label>
            <input
              type={showPassword ? 'text' : 'password'}
              id="loginPassword"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="show-password">
              <input
                type="checkbox"
                id="showLoginPassword"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              <label htmlFor="showLoginPassword">Show Password</label>
            </div>

            <div className="remember">
              <input
                type="checkbox"
                id="loginRemember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <label htmlFor="loginRemember" style={{ fontWeight: 'normal', marginBottom: 0 }}>
                Remember me
              </label>
            </div>

            <button type="submit" id="loginButton" disabled={submitting}>
              {submitting ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <p className="forgot">
            <a href="#forgot" id="forgotPasswordLink" onClick={handleForgotPassword}>
              Forgot Password?
            </a>
          </p>

          <p className="signup-link">
            Don't have an account? <Link to="/signup">Create Account</Link>
          </p>

          <p className="back-home">
            <Link to="/">&larr; Back to Home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
