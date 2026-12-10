import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/home.css';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState('');
  const [searchError, setSearchError] = useState('');

  const handleHeroSearch = (e) => {
    e.preventDefault();
    setSearchError('');

    if (!from.trim() || !to.trim()) {
      setSearchError('Please enter both Starting City and Destination to search rides.');
      return;
    }

    const params = new URLSearchParams({
      from: from.trim(),
      to: to.trim()
    });
    if (date) params.set('date', date);

    navigate(`/trips?${params.toString()}`);
  };

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <p className="tagline">TRAVEL SMART • SAVE MORE</p>

          <h1>
            Your Journey, <span>Your Way.</span>
          </h1>

          <p className="description">
            Find affordable rides, share your extra seat and travel together with Sasta Safar.
          </p>

          <div className="buttons">
            <Link to="/trips" className="btn-primary">
              Find a Trip
            </Link>

            <Link
              to={user?.role === 'driver' ? '/post-ride' : '/trips#offer-section'}
              className="btn-secondary"
            >
              Offer a Seat
            </Link>
          </div>
        </div>

        {/* Search Box */}
        <div className="search-box">
          <h2>Find Your Trip</h2>

          {searchError && (
            <div className="ss-alert error" style={{ marginBottom: '12px', padding: '8px 10px', fontSize: '13px' }}>
              {searchError}
            </div>
          )}

          <form id="heroSearchForm" onSubmit={handleHeroSearch}>
            <label htmlFor="heroFrom">From</label>
            <input
              type="text"
              id="heroFrom"
              placeholder="Starting city"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              required
            />

            <label htmlFor="heroTo">To</label>
            <input
              type="text"
              id="heroTo"
              placeholder="Destination"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              required
            />

            <label htmlFor="heroDate">Date</label>
            <input
              type="date"
              id="heroDate"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />

            <button type="submit" id="heroSearchBtn">
              Search Trip
            </button>
          </form>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <h2>Why Choose Sasta Safar?</h2>
        <p>Travel easily, save money and connect with people.</p>

        <div className="feature-container">
          <div className="feature-card">
            <h3>💰 Save Money</h3>
            <p>Share travel expenses and make your journey more affordable.</p>
          </div>

          <div className="feature-card">
            <h3>🚗 Share Your Seat</h3>
            <p>Have an extra seat? Share it with another traveller and earn.</p>
          </div>

          <div className="feature-card">
            <h3>🛡️ Safe Travel</h3>
            <p>Connect with travellers and enjoy a comfortable journey.</p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how">
        <h2>How Sasta Safar Works</h2>

        <div className="steps">
          <div className="step">
            <span>1</span>
            <h3>Search</h3>
            <p>Find a trip according to your route.</p>
          </div>

          <div className="step">
            <span>2</span>
            <h3>Connect</h3>
            <p>Connect with the traveller.</p>
          </div>

          <div className="step">
            <span>3</span>
            <h3>Travel</h3>
            <p>Enjoy your journey together.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
