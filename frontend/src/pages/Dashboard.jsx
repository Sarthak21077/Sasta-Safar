import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatTripDate } from '../components/RideCard';
import '../styles/dashboard.css';
import '../styles/trips.css';

export default function Dashboard() {
  const { user, refreshUnreadCount } = useAuth();

  const [activeTab, setActiveTab] = useState(
    user?.role === 'driver' ? 'driverRequests' : 'passengerBookings'
  );
  const [passengerFilter, setPassengerFilter] = useState('all');
  const [driverFilter, setDriverFilter] = useState('all');

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [myBookings, setMyBookings] = useState([]);
  const [driverRequests, setDriverRequests] = useState([]);
  const [myRides, setMyRides] = useState([]);
  const [givenReviews, setGivenReviews] = useState([]);
  const [gatewayConfigured, setGatewayConfigured] = useState(false);

  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState({ text: '', type: '' });

  // Edit Ride modal state
  const [editingRide, setEditingRide] = useState(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editSeats, setEditSeats] = useState(1);
  const [editPrice, setEditPrice] = useState(100);

  // Rating modal state
  const [reviewTarget, setReviewTarget] = useState(null); // { rideId, toUserId, toName, route }
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const requests = [
        api.get('/notifications'),
        api.get('/reviews/my'),
        api.get('/payments/status')
      ];

      if (user.role === 'traveller') {
        requests.push(api.get('/bookings/my'));
      } else if (user.role === 'driver') {
        requests.push(api.get('/bookings/driver'));
        requests.push(api.get('/rides/my'));
      }

      const results = await Promise.all(requests);
      setNotifications(results[0].data.notifications || []);
      setUnreadCount(results[0].data.unreadCount || 0);
      setGivenReviews(results[1].data || []);
      setGatewayConfigured(Boolean(results[2].data?.configured));

      if (user.role === 'traveller') {
        setMyBookings(results[3].data || []);
      } else if (user.role === 'driver') {
        setDriverRequests(results[3].data || []);
        setMyRides(results[4].data || []);
      }
    } catch (err) {
      setActionMsg({
        text: err.response?.data?.message || 'Failed to load dashboard data.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'driver') {
      setActiveTab('driverRequests');
    } else if (user?.role === 'traveller') {
      setActiveTab('passengerBookings');
    }
    loadDashboardData();
  }, [user, loadDashboardData]);

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      await refreshUnreadCount();
    } catch (err) {
      setActionMsg({ text: 'Failed to mark notifications as read.', type: 'error' });
    }
  };

  const handleCancelBooking = async (booking) => {
    const route = booking.ride
      ? `${booking.ride.fromDistrict} to ${booking.ride.toDistrict}`
      : 'this trip';
    if (!window.confirm(`Are you sure you want to cancel booking #${booking.bookingCode} (${route})?`)) {
      return;
    }
    try {
      const { data } = await api.patch(`/bookings/${booking._id}/cancel`);
      setActionMsg({ text: data.message, type: 'success' });
      await loadDashboardData();
      await refreshUnreadCount();
    } catch (err) {
      setActionMsg({
        text: err.response?.data?.message || 'Unable to cancel booking.',
        type: 'error'
      });
    }
  };

  const handleAcceptBooking = async (booking) => {
    try {
      const { data } = await api.patch(`/bookings/${booking._id}/accept`);
      setActionMsg({ text: data.message, type: 'success' });
      await loadDashboardData();
      await refreshUnreadCount();
    } catch (err) {
      setActionMsg({
        text: err.response?.data?.message || 'Unable to accept booking.',
        type: 'error'
      });
    }
  };

  const handleRejectBooking = async (booking) => {
    if (
      !window.confirm(
        `Reject booking #${booking.bookingCode} for ${booking.passengerName}? Seats will be restored.`
      )
    ) {
      return;
    }
    try {
      const { data } = await api.patch(`/bookings/${booking._id}/reject`);
      setActionMsg({ text: data.message, type: 'info' });
      await loadDashboardData();
      await refreshUnreadCount();
    } catch (err) {
      setActionMsg({
        text: err.response?.data?.message || 'Unable to reject booking.',
        type: 'error'
      });
    }
  };

  const handleCompleteRide = async (ride) => {
    if (
      !window.confirm(
        `Mark ride ${ride.fromDistrict} → ${ride.toDistrict} as completed? Confirmed passengers will be able to submit ratings.`
      )
    ) {
      return;
    }
    try {
      const { data } = await api.patch(`/rides/${ride._id}/complete`);
      setActionMsg({ text: data.message, type: 'success' });
      await loadDashboardData();
    } catch (err) {
      setActionMsg({
        text: err.response?.data?.message || 'Unable to complete ride.',
        type: 'error'
      });
    }
  };

  const handleCancelRide = async (ride) => {
    if (
      !window.confirm(
        `Cancel ride ${ride.fromDistrict} → ${ride.toDistrict}? All active bookings on this ride will be cancelled.`
      )
    ) {
      return;
    }
    try {
      const { data } = await api.delete(`/rides/${ride._id}`);
      setActionMsg({ text: data.message, type: 'info' });
      await loadDashboardData();
    } catch (err) {
      setActionMsg({
        text: err.response?.data?.message || 'Unable to cancel ride.',
        type: 'error'
      });
    }
  };

  const openEditRideModal = (ride) => {
    setEditingRide(ride);
    setEditDate(ride.date ? new Date(ride.date).toISOString().split('T')[0] : '');
    setEditTime(ride.time || '');
    setEditSeats(ride.totalSeats || 1);
    setEditPrice(ride.pricePerSeat || 100);
  };

  const handleSaveRideEdit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put(`/rides/${editingRide._id}`, {
        date: editDate,
        time: editTime,
        totalSeats: Number(editSeats),
        pricePerSeat: Number(editPrice)
      });
      setActionMsg({ text: data.message, type: 'success' });
      setEditingRide(null);
      await loadDashboardData();
    } catch (err) {
      setActionMsg({
        text: err.response?.data?.message || 'Failed to update ride.',
        type: 'error'
      });
    }
  };

  const hasAlreadyReviewed = (rideId, toUserId) =>
    givenReviews.some((r) => r.ride === rideId && r.toUser === toUserId);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/reviews', {
        rideId: reviewTarget.rideId,
        toUserId: reviewTarget.toUserId,
        rating: Number(ratingVal),
        comment: reviewComment.trim()
      });
      setActionMsg({ text: data.message, type: 'success' });
      setReviewTarget(null);
      setRatingVal(5);
      setReviewComment('');
      await loadDashboardData();
    } catch (err) {
      setActionMsg({
        text: err.response?.data?.message || 'Unable to submit review.',
        type: 'error'
      });
    }
  };

  const filteredPassengerBookings = myBookings.filter((b) =>
    passengerFilter === 'all' ? true : b.status === passengerFilter
  );

  const filteredDriverRequests = driverRequests.filter((b) =>
    driverFilter === 'all' ? true : b.status === driverFilter
  );

  return (
    <div>
      {/* Hero Banner */}
      <section className="dashboard-hero">
        <h1>Ride Management Dashboard</h1>
        <p>
          Track your seat booking requests, view driver approvals, manage posted rides,
          and stay updated in real time.
        </p>
        <div style={{ marginTop: '18px', display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/safety" className="dashboard-safety-btn">
            🛡️ Passenger &amp; Driver Safety Hub &rarr;
          </Link>
          {user?.role === 'driver' && (
            <Link to="/post-ride" className="dashboard-safety-btn">
              🚗 + Post a New Ride &rarr;
            </Link>
          )}
          <Link to="/profile" className="dashboard-safety-btn">
            👤 My Profile &rarr;
          </Link>
        </div>
      </section>

      <main className="dashboard-container">
        {actionMsg.text && (
          <div className={`ss-alert ${actionMsg.type}`}>{actionMsg.text}</div>
        )}

        {/* 1. Notification Center */}
        <section className="notif-panel" id="notifPanel">
          <div className="notif-panel-header">
            <h2>
              🔔 Live Notifications{' '}
              <span style={{ fontSize: '14px', color: '#1769ff', fontWeight: 'normal' }}>
                {unreadCount > 0 ? `(${unreadCount} unread)` : '(All caught up)'}
              </span>
            </h2>
            <button type="button" className="btn-mark-read" onClick={handleMarkAllRead}>
              Mark All as Read
            </button>
          </div>

          <div className="notif-list">
            {notifications.length === 0 ? (
              <div className="no-notif-message">
                No notifications yet. When booking status changes, updates will appear here!
              </div>
            ) : (
              notifications.map((n) => (
                <div key={n._id} className={`notif-item ${n.type || 'info'}`}>
                  <div>
                    <strong>
                      {n.type === 'success'
                        ? '✅ Confirmed: '
                        : n.type === 'danger'
                          ? '❌ Update: '
                          : 'ℹ️ Info: '}
                    </strong>
                    {n.message}
                  </div>
                  <span className="notif-time">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* 2. Role-Aware Tab Navigation */}
        <div className="tab-navigation">
          {user?.role === 'traveller' && (
            <button
              type="button"
              className={`tab-btn ${activeTab === 'passengerBookings' ? 'active' : ''}`}
              onClick={() => setActiveTab('passengerBookings')}
            >
              🧑‍💼 My Bookings (Traveller)
            </button>
          )}

          {user?.role === 'driver' && (
            <>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'driverRequests' ? 'active' : ''}`}
                onClick={() => setActiveTab('driverRequests')}
              >
                🚗 Booking Requests (Driver)
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'myRides' ? 'active' : ''}`}
                onClick={() => setActiveTab('myRides')}
              >
                🗺️ My Posted Rides ({myRides.length})
              </button>
            </>
          )}

          {user?.role === 'admin' && (
            <Link to="/admin" className="tab-btn active" style={{ textDecoration: 'none' }}>
              🛡️ Open Admin Panel &rarr;
            </Link>
          )}
        </div>

        {loading ? (
          <div className="loading-box">Loading dashboard records from MongoDB...</div>
        ) : (
          <>
            {/* TRAVELLER: MY BOOKINGS */}
            {user?.role === 'traveller' && activeTab === 'passengerBookings' && (
              <div>
                <div className="filter-bar">
                  {[
                    { key: 'all', label: 'All Bookings' },
                    { key: 'pending', label: 'Pending' },
                    { key: 'confirmed', label: 'Confirmed' },
                    { key: 'completed', label: 'Completed' },
                    { key: 'rejected', label: 'Rejected' },
                    { key: 'cancelled', label: 'Cancelled' }
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className={`filter-btn ${passengerFilter === f.key ? 'active' : ''}`}
                      onClick={() => setPassengerFilter(f.key)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="booking-grid">
                  {filteredPassengerBookings.length === 0 ? (
                    <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                      <h3>No Bookings Found</h3>
                      <p>
                        You have no {passengerFilter === 'all' ? '' : passengerFilter} bookings at the moment.
                      </p>
                      <Link to="/trips">Find a Trip to Book</Link>
                    </div>
                  ) : (
                    filteredPassengerBookings.map((b) => {
                      const ride = b.ride;
                      const driver = ride?.driver;
                      const vehicle = ride?.vehicle;
                      const canRate =
                        b.status === 'completed' &&
                        ride &&
                        driver &&
                        !hasAlreadyReviewed(ride._id, driver._id);

                      return (
                        <div key={b._id} className="booking-card">
                          <div>
                            <div className="booking-card-header">
                              <span className="booking-id">Booking ID: {b.bookingCode}</span>
                              <span className={`status-badge ${b.status}`}>{b.status}</span>
                            </div>

                            <div className="booking-route">
                              {ride?.fromDistrict || 'Origin'}
                              <span className="arrow">&rarr;</span>
                              {ride?.toDistrict || 'Destination'}
                            </div>

                            {vehicle && (
                              <div className="car-badge">
                                🚗 {vehicle.company} {vehicle.model} &bull; {vehicle.category}
                              </div>
                            )}

                            <div className="booking-detail-row">
                              <span>Vehicle No:</span>
                              <span className="vehicle-plate">{vehicle?.vehicleNumber || 'N/A'}</span>
                            </div>
                            <div className="booking-detail-row">
                              <span>Travel Date:</span>
                              <strong>
                                {formatTripDate(ride?.date)} ({ride?.time || ''})
                              </strong>
                            </div>
                            <div className="booking-detail-row">
                              <span>Driver:</span>
                              <strong>
                                {driver?.name || 'Driver'} ({driver?.phone || 'N/A'})
                              </strong>
                            </div>
                            <div className="booking-detail-row">
                              <span>Seats Booked:</span>
                              <strong>{b.seatsBooked} Seat(s)</strong>
                            </div>
                            <div className="booking-detail-row">
                              <span>Payment Status:</span>
                              <span className={`status-badge ${b.paymentStatus}`}>
                                {b.paymentStatus === 'pending_integration'
                                  ? 'Pending Integration'
                                  : b.paymentStatus}
                              </span>
                            </div>

                            <div className="total-amount-box">
                              <span>Total Amount:</span>
                              <span className="amount">₹{b.totalFare}</span>
                            </div>
                          </div>

                          <div className="booking-card-actions">
                            {['pending', 'confirmed'].includes(b.status) && (
                              <button
                                type="button"
                                className="btn-cancel-booking"
                                onClick={() => handleCancelBooking(b)}
                              >
                                Cancel Booking
                              </button>
                            )}

                            {canRate && (
                              <button
                                type="button"
                                className="btn-action-blue"
                                onClick={() =>
                                  setReviewTarget({
                                    rideId: ride._id,
                                    toUserId: driver._id,
                                    toName: driver.name,
                                    route: `${ride.fromDistrict} → ${ride.toDistrict}`
                                  })
                                }
                              >
                                ⭐ Rate Driver
                              </button>
                            )}

                            {b.status === 'completed' &&
                              ride &&
                              driver &&
                              hasAlreadyReviewed(ride._id, driver._id) && (
                                <div style={{ width: '100%', textAlign: 'center', fontSize: '13px', color: '#2e7d32', fontWeight: 'bold' }}>
                                  ✓ Rating Submitted
                                </div>
                              )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {!gatewayConfigured && myBookings.length > 0 && (
                  <div className="ss-alert info" style={{ marginTop: '24px' }}>
                    💳 <strong>Razorpay Payment Gateway:</strong> Currently marked as{' '}
                    <strong>Pending Integration</strong> because live/test merchant credentials are
                    not configured in backend <code>.env</code>.
                  </div>
                )}
              </div>
            )}

            {/* DRIVER: BOOKING REQUESTS */}
            {user?.role === 'driver' && activeTab === 'driverRequests' && (
              <div>
                <div className="filter-bar">
                  {[
                    { key: 'all', label: 'All Requests' },
                    { key: 'pending', label: 'Pending Action' },
                    { key: 'confirmed', label: 'Accepted' },
                    { key: 'completed', label: 'Completed' },
                    { key: 'rejected', label: 'Rejected' }
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className={`filter-btn ${driverFilter === f.key ? 'active' : ''}`}
                      onClick={() => setDriverFilter(f.key)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="booking-grid">
                  {filteredDriverRequests.length === 0 ? (
                    <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                      <h3>No Booking Requests</h3>
                      <p>
                        There are no {driverFilter === 'all' ? '' : driverFilter} booking requests right now.
                      </p>
                      <Link to="/post-ride">Offer a Seat / Post a Ride</Link>
                    </div>
                  ) : (
                    filteredDriverRequests.map((req) => {
                      const ride = req.ride;
                      const travellerId = req.traveller?._id;
                      const canRateTraveller =
                        req.status === 'completed' &&
                        ride &&
                        travellerId &&
                        !hasAlreadyReviewed(ride._id, travellerId);

                      return (
                        <div key={req._id} className="booking-card">
                          <div>
                            <div className="booking-card-header">
                              <span className="booking-id">Request ID: {req.bookingCode}</span>
                              <span className={`status-badge ${req.status}`}>{req.status}</span>
                            </div>

                            <div className="booking-route">
                              {ride?.fromDistrict}
                              <span className="arrow">&rarr;</span>
                              {ride?.toDistrict}
                            </div>

                            {ride?.vehicle && (
                              <div className="car-badge">
                                🚗 {ride.vehicle.company} {ride.vehicle.model} ({ride.vehicle.vehicleNumber})
                              </div>
                            )}

                            <div className="booking-detail-row">
                              <span>Passenger:</span>
                              <strong>{req.passengerName}</strong>
                            </div>
                            <div className="booking-detail-row">
                              <span>Contact:</span>
                              <strong>{req.passengerPhone}</strong>
                            </div>
                            <div className="booking-detail-row">
                              <span>Seats Requested:</span>
                              <strong>{req.seatsBooked} Seat(s)</strong>
                            </div>
                            <div className="booking-detail-row">
                              <span>Trip Date:</span>
                              <strong>
                                {formatTripDate(ride?.date)} ({ride?.time})
                              </strong>
                            </div>

                            <div className="total-amount-box">
                              <span>Total Booking Amount:</span>
                              <span className="amount">₹{req.totalFare}</span>
                            </div>
                          </div>

                          {req.status === 'pending' ? (
                            <div className="booking-card-actions">
                              <button
                                type="button"
                                className="btn-accept"
                                onClick={() => handleAcceptBooking(req)}
                              >
                                Accept Booking
                              </button>
                              <button
                                type="button"
                                className="btn-reject"
                                onClick={() => handleRejectBooking(req)}
                              >
                                Reject Booking
                              </button>
                            </div>
                          ) : canRateTraveller ? (
                            <div className="booking-card-actions">
                              <button
                                type="button"
                                className="btn-action-blue"
                                onClick={() =>
                                  setReviewTarget({
                                    rideId: ride._id,
                                    toUserId: travellerId,
                                    toName: req.passengerName,
                                    route: `${ride.fromDistrict} → ${ride.toDistrict}`
                                  })
                                }
                              >
                                ⭐ Rate Traveller
                              </button>
                            </div>
                          ) : (
                            <div style={{ marginTop: '15px', textAlign: 'center', fontSize: '13px', color: '#777' }}>
                              Status: <strong style={{ textTransform: 'capitalize' }}>{req.status}</strong>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* DRIVER: MY POSTED RIDES */}
            {user?.role === 'driver' && activeTab === 'myRides' && (
              <div className="booking-grid">
                {myRides.length === 0 ? (
                  <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                    <h3>No Posted Rides Yet</h3>
                    <p>You haven't published any inter-district rides yet.</p>
                    <Link to="/post-ride">Post Your First Ride</Link>
                  </div>
                ) : (
                  myRides.map((ride) => (
                    <div key={ride._id} className="booking-card">
                      <div>
                        <div className="booking-card-header">
                          <span className="booking-id">{formatTripDate(ride.date)}</span>
                          <span className={`status-badge ${ride.status}`}>{ride.status}</span>
                        </div>

                        <div className="booking-route">
                          {ride.fromDistrict}
                          <span className="arrow">&rarr;</span>
                          {ride.toDistrict}
                        </div>

                        <div className="car-badge">
                          🚗 {ride.vehicle?.company} {ride.vehicle?.model} ({ride.vehicle?.vehicleNumber})
                        </div>

                        <div className="booking-detail-row">
                          <span>Departure Time:</span>
                          <strong>{ride.time}</strong>
                        </div>
                        <div className="booking-detail-row">
                          <span>Distance:</span>
                          <strong>{ride.distanceKm} km</strong>
                        </div>
                        <div className="booking-detail-row">
                          <span>Seats Available / Total:</span>
                          <strong>
                            {ride.availableSeats} / {ride.totalSeats}
                          </strong>
                        </div>

                        <div className="total-amount-box">
                          <span>Price Per Seat:</span>
                          <span className="amount">₹{ride.pricePerSeat}</span>
                        </div>
                      </div>

                      {ride.status === 'active' && (
                        <div className="booking-card-actions">
                          <button
                            type="button"
                            className="btn-action-blue"
                            onClick={() => openEditRideModal(ride)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-accept"
                            onClick={() => handleCompleteRide(ride)}
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            className="btn-reject"
                            onClick={() => handleCancelRide(ride)}
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Edit Ride Modal */}
      {editingRide && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingRide(null);
          }}
        >
          <div className="modal-box">
            <h3>Edit Ride ({editingRide.fromDistrict} &rarr; {editingRide.toDistrict})</h3>
            <form onSubmit={handleSaveRideEdit}>
              <label htmlFor="editRideDate">Travel Date</label>
              <input
                id="editRideDate"
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                required
              />

              <label htmlFor="editRideTime">Departure Time</label>
              <input
                id="editRideTime"
                type="time"
                value={editTime}
                onChange={(e) => setEditTime(e.target.value)}
                required
              />

              <label htmlFor="editRideSeats">Total Offered Seats</label>
              <input
                id="editRideSeats"
                type="number"
                min={1}
                max={10}
                value={editSeats}
                onChange={(e) => setEditSeats(e.target.value)}
                required
              />

              <label htmlFor="editRidePrice">Price Per Seat (₹)</label>
              <input
                id="editRidePrice"
                type="number"
                min={50}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                required
              />

              <div className="modal-buttons">
                <button type="button" className="btn-cancel" onClick={() => setEditingRide(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-confirm">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rating & Review Modal */}
      {reviewTarget && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewTarget(null);
          }}
        >
          <div className="modal-box">
            <h3>⭐ Rate &amp; Review {reviewTarget.toName}</h3>
            <div className="modal-trip-summary">
              <strong>Journey:</strong> {reviewTarget.route}
            </div>
            <form onSubmit={handleSubmitReview}>
              <label htmlFor="ratingSelect">Star Rating (1 to 5)</label>
              <select
                id="ratingSelect"
                value={ratingVal}
                onChange={(e) => setRatingVal(e.target.value)}
              >
                <option value="5">⭐⭐⭐⭐⭐ (5 - Excellent)</option>
                <option value="4">⭐⭐⭐⭐ (4 - Good)</option>
                <option value="3">⭐⭐⭐ (3 - Average)</option>
                <option value="2">⭐⭐ (2 - Below Average)</option>
                <option value="1">⭐ (1 - Poor)</option>
              </select>

              <label htmlFor="reviewComment">Review Comment (Optional)</label>
              <textarea
                id="reviewComment"
                rows={3}
                placeholder="Share your experience..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
              />

              <div className="modal-buttons">
                <button type="button" className="btn-cancel" onClick={() => setReviewTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-confirm">
                  Submit Rating
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
