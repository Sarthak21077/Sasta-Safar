import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/auth.css';

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('traveller');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [terms, setTerms] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ text: '', type: '' });

    if (name.trim().length < 3) {
      setMessage({ text: 'Please enter your full name (at least 3 characters).', type: 'error' });
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setMessage({ text: 'Please enter a valid email address.', type: 'error' });
      return;
    }
    if (!/^[0-9]{10}$/.test(phone.trim())) {
      setMessage({ text: 'Please enter a valid 10-digit phone number.', type: 'error' });
      return;
    }
    if (password.length < 6) {
      setMessage({ text: 'Password must be at least 6 characters long.', type: 'error' });
      return;
    }
    if (password !== confirm) {
      setMessage({ text: 'Passwords do not match.', type: 'error' });
      return;
    }
    if (!terms) {
      setMessage({ text: 'You must agree to the Terms & Conditions.', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        password
      });

      setMessage({
        text: 'Account created successfully! Redirecting to login...',
        type: 'success'
      });

      setTimeout(() => {
        navigate('/login');
      }, 900);
    } catch (err) {
      setMessage({
        text: err.response?.data?.message || 'Unable to create account. Please try again.',
        type: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="signup-container">
        <div className="signup-box">
          <h1>Sasta Safar</h1>
          <p className="tagline">Travel Smart. Travel Together.</p>
          <h2>Create Account</h2>

          {message.text && (
            <div id="signupMessage" className={`message-box ${message.type}`}>
              {message.text}
            </div>
          )}

          <form id="signupForm" onSubmit={handleSubmit}>
            <label htmlFor="name">Full Name</label>
            <input
              type="text"
              id="name"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="phone">Phone Number</label>
            <input
              type="tel"
              id="phone"
              placeholder="Enter 10-digit phone number"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />

            <label htmlFor="role">I am primarily a</label>
            <select
              id="role"
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            >
              <option value="traveller">Traveller / Passenger (Book Rides)</option>
              <option value="driver">Driver (Offer Rides)</option>
            </select>

            <label htmlFor="password">Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              id="password"
              placeholder="Create a password (min 6 characters)"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <label htmlFor="confirm">Confirm Password</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              id="confirm"
              placeholder="Re-enter your password"
              minLength={6}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />

            <div className="show-password">
              <input
                type="checkbox"
                id="showSignupPassword"
                checked={showPasswords}
                onChange={(e) => setShowPasswords(e.target.checked)}
              />
              <label htmlFor="showSignupPassword">Show Passwords</label>
            </div>

            <div className="terms">
              <input
                type="checkbox"
                id="terms"
                checked={terms}
                onChange={(e) => setTerms(e.target.checked)}
                required
              />
              <label htmlFor="terms">I agree to the Terms &amp; Conditions</label>
            </div>

            <button type="submit" id="signupButton" disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>

          <p className="login-link">
            Already have an account? <Link to="/login">Login</Link>
          </p>

          <p className="back-home">
            <Link to="/">&larr; Back to Home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
