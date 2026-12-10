import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatTripDate } from '../components/RideCard';
import '../styles/trips.css';
import '../styles/dashboard.css';

export default function BookingPage() {
  const { rideId } = useParams();
  const { user, refreshUnreadCount } = useAuth();
  const navigate = useNavigate();

  const [ride, setRide] = useState(null);
  const [driverReviews, setDriverReviews] = useState([]);
  const [gatewayStatus, setGatewayStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [passengerName, setPassengerName] = useState(user?.name || '');
  const [passengerPhone, setPassengerPhone] = useState(user?.phone || '');
  const [seatsBooked, setSeatsBooked] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    if (user) {
      setPassengerName(user.name || '');
      setPassengerPhone(user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    const loadDetails = async () => {
      setLoading(true);
      setError('');
      try {
        const [rideRes, payRes] = await Promise.all([
          api.get(`/rides/${rideId}`),
          api.get('/payments/status')
        ]);
        setRide(rideRes.data.ride);
        setDriverReviews(rideRes.data.driverReviews || []);
        setGatewayStatus(payRes.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load ride details.');
      } finally {
        setLoading(false);
      }
    };
    loadDetails();
  }, [rideId]);

  const handleBook = async (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      navigate('/login', { state: { from: `/bookings/${rideId}` } });
      return;
    }

    if (user.role !== 'traveller') {
      setError('Only Traveller accounts can book seats.');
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
      setConfirmedBooking(data.booking);
      setRide((prev) => ({ ...prev, availableSeats: data.remainingSeats }));
      await refreshUnreadCount();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create booking.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading-box">Loading ride and booking details...</div>;
  }

  if (error && !ride) {
    return (
      <section className="dashboard-container">
        <div className="ss-alert error">{error}</div>
        <Link to="/trips" className="btn-primary">
          &larr; Back to Available Trips
        </Link>
      </section>
    );
  }

  const totalFare = (ride?.pricePerSeat || 0) * seatsBooked;
  const isFull = !ride || ride.availableSeats <= 0 || ride.status !== 'active';

  return (
    <div className="trips-page">
      <section className="page-title">
        <h1>
          {ride.fromDistrict} &rarr; {ride.toDistrict}
        </h1>
        <p>
          Review driver &amp; vehicle details, select your seats, and confirm your booking.
        </p>
      </section>

      <section className="dashboard-container">
        <div className="profile-grid">
          {/* Left: Ride, Driver & Vehicle Information */}
          <div className="panel-card">
            <h2>🚗 Ride &amp; Vehicle Details</h2>

            <div className="booking-detail-row">
              <span>Route:</span>
              <strong>
                {ride.fromDistrict} &rarr; {ride.toDistrict}
              </strong>
            </div>
            <div className="booking-detail-row">
              <span>Date &amp; Departure:</span>
              <strong>
                {formatTripDate(ride.date)} at {ride.time}
              </strong>
            </div>
            <div className="booking-detail-row">
              <span>Distance:</span>
              <strong>{ride.distanceKm} km</strong>
            </div>
            <div className="booking-detail-row">
              <span>Vehicle:</span>
              <strong>
                {ride.vehicle?.company} {ride.vehicle?.model} ({ride.vehicle?.category})
              </strong>
            </div>
            <div className="booking-detail-row">
              <span>Registration No:</span>
              <span className="vehicle-plate">{ride.vehicle?.vehicleNumber}</span>
            </div>
            <div className="booking-detail-row">
              <span>Available Seats:</span>
              <strong>
                {ride.availableSeats} / {ride.totalSeats}
              </strong>
            </div>
            <div className="booking-detail-row">
              <span>Price Per Seat:</span>
              <strong style={{ color: '#1769ff', fontSize: '18px' }}>₹{ride.pricePerSeat}</strong>
            </div>

            <hr style={{ margin: '18px 0', border: 'none', borderTop: '1px solid #eee' }} />

            <h3>👤 Driver Profile &amp; Ratings</h3>
            <div className="booking-detail-row">
              <span>Driver Name:</span>
              <strong>{ride.driver?.name}</strong>
            </div>
            <div className="booking-detail-row">
              <span>Contact:</span>
              <strong>+91 {ride.driver?.phone}</strong>
            </div>
            <div className="booking-detail-row">
              <span>Community Rating:</span>
              <strong>
                {ride.driver?.ratingCount > 0
                  ? `⭐ ${ride.driver.avgRating.toFixed(1)} / 5 (${ride.driver.ratingCount} reviews)`
                  : 'No ratings yet'}
              </strong>
            </div>

            {driverReviews.length > 0 && (
              <div style={{ marginTop: '14px' }}>
                <strong style={{ fontSize: '13px', color: '#555' }}>Recent Reviews:</strong>
                {driverReviews.map((rev) => (
                  <div
                    key={rev._id}
                    style={{
                      background: '#f5f8ff',
                      padding: '10px',
                      borderRadius: '6px',
                      marginTop: '8px',
                      fontSize: '13px'
                    }}
                  >
                    <div>
                      <strong>{rev.fromUser?.name || 'Traveller'}</strong> — ⭐ {rev.rating}/5
                    </div>
                    {rev.comment && <p style={{ color: '#555', marginTop: '4px' }}>{rev.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Seat Booking & Payment Status */}
          <div className="panel-card">
            <h2>💺 Book Seats</h2>

            {confirmedBooking ? (
              <div>
                <div className="ss-alert success">
                  <strong>Booking Confirmed Request Submitted!</strong>
                  <br />
                  Booking ID: <strong>#{confirmedBooking.bookingCode}</strong>
                  <br />
                  Seats Reserved: <strong>{confirmedBooking.seatsBooked}</strong>
                  <br />
                  Total Fare: <strong>₹{confirmedBooking.totalFare}</strong>
                  <br />
                  Booking Status: <strong>{confirmedBooking.status.toUpperCase()}</strong>
                  <br />
                  Payment Status:{' '}
                  <strong>
                    {confirmedBooking.paymentStatus === 'pending_integration'
                      ? 'Pending Integration'
                      : confirmedBooking.paymentStatus.toUpperCase()}
                  </strong>
                </div>

                {!gatewayStatus?.configured && (
                  <div className="ss-alert warning">
                    💳 <strong>Online Payment Status: Pending Integration.</strong> Razorpay merchant
                    credentials are not configured in this environment, so no online charge was
                    processed. You can view and manage this booking in your Dashboard.
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <Link to="/dashboard" className="btn-primary" style={{ margin: 0 }}>
                    View in Dashboard &rarr;
                  </Link>
                  <Link to="/trips" className="btn-secondary" style={{ margin: 0 }}>
                    Browse More Rides
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {error && <div className="ss-alert error">{error}</div>}

                {!gatewayStatus?.configured && (
                  <div className="ss-alert info">
                    💳 <strong>Payment Gateway:</strong> Razorpay integration is marked as{' '}
                    <strong>Pending Integration</strong> (merchant credentials not configured).
                  </div>
                )}

                <form className="profile-form" onSubmit={handleBook}>
                  <label htmlFor="bpName">Passenger Full Name</label>
                  <input
                    id="bpName"
                    type="text"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    required
                  />

                  <label htmlFor="bpPhone">10-Digit Contact Number</label>
                  <input
                    id="bpPhone"
                    type="tel"
                    maxLength={10}
                    value={passengerPhone}
                    onChange={(e) => setPassengerPhone(e.target.value)}
                    required
                  />

                  <label htmlFor="bpSeats">Number of Seats</label>
                  <input
                    id="bpSeats"
                    type="number"
                    min={1}
                    max={Math.max(1, ride.availableSeats)}
                    value={seatsBooked}
                    onChange={(e) =>
                      setSeatsBooked(
                        Math.min(Math.max(1, parseInt(e.target.value, 10) || 1), Math.max(1, ride.availableSeats))
                      )
                    }
                    disabled={isFull}
                    required
                  />

                  <div className="estimated-amount-box">
                    <span>Total Booking Fare:</span>
                    <span className="total-price">₹{totalFare}</span>
                  </div>

                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: '100%', marginRight: 0 }}
                    disabled={submitting || isFull || (user && user.id === ride.driver?._id)}
                  >
                    {isFull
                      ? 'No Seats Available'
                      : user?.id === ride.driver?._id
                        ? 'Cannot Book Own Ride'
                        : submitting
                          ? 'Submitting Request...'
                          : user
                            ? 'Confirm Seat Booking'
                            : 'Login to Book Seat'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
