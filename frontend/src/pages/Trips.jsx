import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useLocation, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import RideCard from '../components/RideCard';
import BookingModal from '../components/BookingModal';
import OfferRideForm from '../components/OfferRideForm';
import '../styles/trips.css';

export default function Trips() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const [from, setFrom] = useState(searchParams.get('from') || '');
  const [to, setTo] = useState(searchParams.get('to') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [sortBy, setSortBy] = useState('date_asc');

  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRide, setSelectedRide] = useState(null);
  const [bookingBanner, setBookingBanner] = useState('');

  const fetchRides = useCallback(async (params) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/rides/search', { params });
      setRides(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load rides from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialFrom = searchParams.get('from') || '';
    const initialTo = searchParams.get('to') || '';
    const initialDate = searchParams.get('date') || '';
    setFrom(initialFrom);
    setTo(initialTo);
    setDate(initialDate);
    fetchRides({ from: initialFrom, to: initialTo, date: initialDate, sortBy });
  }, [searchParams, sortBy, fetchRides]);

  useEffect(() => {
    if (location.hash === '#offer-section') {
      const el = document.getElementById('offer-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  const handleSearch = (e) => {
    e.preventDefault();
    const next = {};
    if (from.trim()) next.from = from.trim();
    if (to.trim()) next.to = to.trim();
    if (date) next.date = date;
    setSearchParams(next);
  };

  const handleReset = () => {
    setFrom('');
    setTo('');
    setDate('');
    setSearchParams({});
  };

  const handleBookingSuccess = (data) => {
    setSelectedRide(null);
    setBookingBanner(
      `🎉 Booking Request #${data.booking.bookingCode} Submitted (Status: PENDING)! Check your Dashboard for driver updates.`
    );
    fetchRides({ from, to, date, sortBy });
  };

  const handleRideCreated = () => {
    fetchRides({ from, to, date, sortBy });
    const listEl = document.getElementById('availableTripsSection');
    if (listEl) listEl.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="trips-page">
      {/* Page Title + Search Bar */}
      <section className="page-title">
        <h1>Find a Trip</h1>
        <p>Search affordable rides, check car details, and travel together.</p>

        <form className="search-bar" id="tripSearchForm" onSubmit={handleSearch}>
          <input
            type="text"
            id="tripFrom"
            placeholder="From (e.g. Etawah)"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <input
            type="text"
            id="tripTo"
            placeholder="To (e.g. Delhi)"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <input
            type="date"
            id="tripDate"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort rides"
          >
            <option value="date_asc">Sort: Earliest Departure</option>
            <option value="price_asc">Sort: Lowest Price</option>
            <option value="price_desc">Sort: Highest Price</option>
            <option value="newest">Sort: Newly Posted</option>
          </select>

          <button type="submit" id="tripSearchBtn">
            Search
          </button>
          <button type="button" id="resetSearchBtn" className="btn-reset" onClick={handleReset}>
            Show All
          </button>
        </form>
      </section>

      {/* Trips List Section */}
      <section className="trips" id="availableTripsSection">
        <h2>Available Trips ({rides.length})</h2>

        {bookingBanner && (
          <div className="ss-alert success">
            {bookingBanner}{' '}
            <Link to="/dashboard" style={{ fontWeight: 'bold', color: '#155724' }}>
              Go to Dashboard &rarr;
            </Link>
          </div>
        )}

        {error && <div className="ss-alert error">{error}</div>}

        {loading ? (
          <div className="loading-box">Loading available rides from MongoDB...</div>
        ) : rides.length === 0 ? (
          <div id="noTripsMessage" className="no-trips">
            <h3>No trips found for this route</h3>
            <p>Try searching another city/date or post a ride if you are driving!</p>
            <button type="button" id="noTripsResetBtn" onClick={handleReset}>
              View All Available Trips
            </button>
          </div>
        ) : (
          <div className="trip-container" id="tripContainer">
            {rides.map((ride) => (
              <RideCard
                key={ride._id}
                ride={ride}
                currentUserId={user?.id}
                onBookClick={(r) => setSelectedRide(r)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Offer a Seat Section */}
      <section className="offer-section" id="offer-section">
        <h2>Offer a Seat / Post a Trip</h2>
        <p>
          Driving somewhere with empty seats? Select your car, get automatic fair fare calculation,
          and connect with verified travellers.
        </p>

        <OfferRideForm onRideCreated={handleRideCreated} />
      </section>

      {/* Passenger Seat Booking Modal Popup */}
      <BookingModal
        ride={selectedRide}
        onClose={() => setSelectedRide(null)}
        onBooked={handleBookingSuccess}
      />
    </div>
  );
}
