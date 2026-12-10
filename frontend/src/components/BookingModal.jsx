import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatTripDate } from './RideCard';

export default function BookingModal({ ride, onClose, onBooked }) {
  const { user, refreshUnreadCount } = useAuth();
  const navigate = useNavigate();

  const [passengerName, setPassengerName] = useState(user?.name || '');
  const [passengerPhone, setPassengerPhone] = useState(user?.phone || '');
  const [seatsBooked, setSeatsBooked] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setPassengerName(user.name || '');
      setPassengerPhone(user.phone || '');
    }
    setSeatsBooked(1);
    setError('');
  }, [ride, user]);

  if (!ride) return null;

  const availableSeats = ride.availableSeats || 0;
  const pricePerSeat = ride.pricePerSeat || 0;
  const totalAmount = seatsBooked * pricePerSeat;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      navigate('/login', { state: { from: `/bookings/${ride._id}` } });
      return;
    }

    if (user.role !== 'traveller') {
      setError('Only Traveller accounts can book seats. Please sign up or log in with a Traveller account.');
      return;
    }

    if (!passengerName.trim()) {
      setError('Please enter passenger full name.');
      return;
    }
    if (!/^[0-9]{10}$/.test(passengerPhone.trim())) {
      setError('Please enter a valid 10-digit contact number.');
      return;
    }
    if (seatsBooked < 1 || seatsBooked > availableSeats) {
      setError(`Please select between 1 and ${availableSeats} available seats.`);
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        rideId: ride._id,
        seatsBooked: Number(seatsBooked),
        passengerName: passengerName.trim(),
        passengerPhone: passengerPhone.trim()
      });

      await refreshUnreadCount();
      if (onBooked) {
        onBooked(data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      id="bookingModal"
      onClick={(e) => {
        if (e.target.id === 'bookingModal') onClose();
      }}
    >
      <div className="modal-box">
        <h3>Request Seat Booking</h3>

        <div className="modal-trip-summary">
          <strong>Route:</strong> {ride.fromDistrict} &rarr; {ride.toDistrict}
          <br />
          <strong>Date &amp; Time:</strong> {formatTripDate(ride.date)} at {ride.time}
          <br />
          <strong>Driver:</strong> {ride.driver?.name || 'Driver'}
          <br />
          <strong>Vehicle:</strong> {ride.vehicle?.company} {ride.vehicle?.model} ({ride.vehicle?.vehicleNumber})
          <br />
          <strong>Fare:</strong> ₹{pricePerSeat} / seat
          <br />
          <strong>Available Seats:</strong> {availableSeats}
        </div>

        {error && <div className="ss-alert error">{error}</div>}

        {!user && (
          <div className="ss-alert info">
            Please <strong>log in as a Traveller</strong> to book seats on this ride.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="passengerName">Passenger Full Name</label>
          <input
            type="text"
            id="passengerName"
            placeholder="Enter your full name"
            value={passengerName}
            onChange={(e) => setPassengerName(e.target.value)}
            required
          />

          <label htmlFor="passengerPhone">Contact Number</label>
          <input
            type="tel"
            id="passengerPhone"
            placeholder="Enter 10-digit phone number"
            maxLength={10}
            value={passengerPhone}
            onChange={(e) => setPassengerPhone(e.target.value)}
            required
          />

          <label htmlFor="passengerSeats">Number of Seats to Book</label>
          <input
            type="number"
            id="passengerSeats"
            min={1}
            max={Math.max(1, availableSeats)}
            value={seatsBooked}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10) || 1;
              setSeatsBooked(Math.min(Math.max(1, val), Math.max(1, availableSeats)));
            }}
            required
          />

          <div className="estimated-amount-box">
            <span>Total Estimated Booking Amount:</span>
            <span className="total-price">₹{totalAmount}</span>
          </div>

          <p style={{ fontSize: '12.5px', color: '#666', marginBottom: '15px', lineHeight: 1.4 }}>
            ℹ️ <em>Seats are reserved immediately to prevent double-booking and submitted with status{' '}
            <strong>"Pending"</strong> for driver confirmation. Payment status is marked{' '}
            <strong>Pending Integration</strong> (Razorpay credentials not configured).</em>
          </p>

          <div className="modal-buttons">
            <button type="button" className="btn-cancel" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn-confirm" disabled={submitting}>
              {submitting ? 'Submitting...' : user ? 'Confirm Booking Request' : 'Login to Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
