import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { formatTripDate } from '../components/RideCard';
import '../styles/dashboard.css';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('users');
  const [stats, setStats] = useState({
    usersCount: 0,
    ridesCount: 0,
    bookingsCount: 0,
    paymentsCount: 0,
    openComplaintsCount: 0
  });
  const [users, setUsers] = useState([]);
  const [rides, setRides] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, ridesRes, bookingsRes, complaintsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/rides'),
        api.get('/admin/bookings'),
        api.get('/admin/complaints')
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data || []);
      setRides(ridesRes.data || []);
      setBookings(bookingsRes.data || []);
      setComplaints(complaintsRes.data || []);
    } catch (err) {
      setMsg({
        text: err.response?.data?.message || 'Failed to load admin records.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleToggleBlock = async (u) => {
    try {
      const { data } = await api.patch(`/admin/users/${u._id}/block`);
      setMsg({ text: data.message, type: 'success' });
      setUsers((prev) => prev.map((item) => (item._id === u._id ? data.user : item)));
    } catch (err) {
      setMsg({
        text: err.response?.data?.message || 'Failed to update user status.',
        type: 'error'
      });
    }
  };

  const handleComplaintStatus = async (cId, status) => {
    try {
      const { data } = await api.patch(`/admin/complaints/${cId}`, { status });
      setMsg({ text: data.message, type: 'success' });
      setComplaints((prev) => prev.map((c) => (c._id === cId ? data.complaint : c)));
    } catch (err) {
      setMsg({
        text: err.response?.data?.message || 'Failed to update complaint status.',
        type: 'error'
      });
    }
  };

  return (
    <div>
      <section className="dashboard-hero">
        <h1>🛡️ Admin Supervision Panel</h1>
        <p>Monitor users, rides, bookings, and resolve safety complaints across Sasta Safar.</p>
      </section>

      <main className="dashboard-container">
        {msg.text && <div className={`ss-alert ${msg.type}`}>{msg.text}</div>}

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.usersCount}</div>
            <div className="stat-label">Registered Users</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.ridesCount}</div>
            <div className="stat-label">Total Rides</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.bookingsCount}</div>
            <div className="stat-label">Total Bookings</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.openComplaintsCount}</div>
            <div className="stat-label">Open Complaints</div>
          </div>
        </div>

        <div className="tab-navigation">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            👥 Users ({users.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'rides' ? 'active' : ''}`}
            onClick={() => setActiveTab('rides')}
          >
            🚗 Rides ({rides.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
            onClick={() => setActiveTab('bookings')}
          >
            📋 Bookings ({bookings.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'complaints' ? 'active' : ''}`}
            onClick={() => setActiveTab('complaints')}
          >
            🚩 Complaints ({complaints.length})
          </button>
        </div>

        {loading ? (
          <div className="loading-box">Loading admin data...</div>
        ) : (
          <div className="panel-card table-responsive">
            {activeTab === 'users' && (
              <table className="ss-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>{u.phone}</td>
                      <td style={{ textTransform: 'capitalize' }}>{u.role}</td>
                      <td>
                        <span className={`status-badge ${u.isBlocked ? 'rejected' : 'confirmed'}`}>
                          {u.isBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>
                      <td>
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            className={u.isBlocked ? 'btn-accept' : 'btn-reject'}
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                            onClick={() => handleToggleBlock(u)}
                          >
                            {u.isBlocked ? 'Unblock' : 'Block'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'rides' && (
              <table className="ss-table">
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Driver</th>
                    <th>Vehicle</th>
                    <th>Date &amp; Time</th>
                    <th>Seats Left</th>
                    <th>Fare</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rides.map((r) => (
                    <tr key={r._id}>
                      <td><strong>{r.fromDistrict} &rarr; {r.toDistrict}</strong></td>
                      <td>{r.driver?.name}</td>
                      <td>{r.vehicle?.company} {r.vehicle?.model} ({r.vehicle?.vehicleNumber})</td>
                      <td>{formatTripDate(r.date)} {r.time}</td>
                      <td>{r.availableSeats} / {r.totalSeats}</td>
                      <td>₹{r.pricePerSeat}</td>
                      <td><span className={`status-badge ${r.status}`}>{r.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'bookings' && (
              <table className="ss-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Traveller</th>
                    <th>Route</th>
                    <th>Seats</th>
                    <th>Total Fare</th>
                    <th>Status</th>
                    <th>Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td><strong>#{b.bookingCode}</strong></td>
                      <td>{b.passengerName} ({b.passengerPhone})</td>
                      <td>{b.ride ? `${b.ride.fromDistrict} → ${b.ride.toDistrict}` : 'N/A'}</td>
                      <td>{b.seatsBooked}</td>
                      <td>₹{b.totalFare}</td>
                      <td><span className={`status-badge ${b.status}`}>{b.status}</span></td>
                      <td>
                        <span className={`status-badge ${b.paymentStatus}`}>
                          {b.paymentStatus === 'pending_integration' ? 'Pending Integration' : b.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'complaints' && (
              <table className="ss-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Raised By</th>
                    <th>Category</th>
                    <th>Reference</th>
                    <th>Description</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((c) => (
                    <tr key={c._id}>
                      <td><strong>#{c.reportCode}</strong></td>
                      <td>{c.raisedBy?.name} ({c.raisedBy?.role})</td>
                      <td>{c.category}</td>
                      <td>{c.reference}</td>
                      <td>{c.description}</td>
                      <td>
                        <select
                          value={c.status}
                          onChange={(e) => handleComplaintStatus(c._id, e.target.value)}
                          style={{ padding: '6px', borderRadius: '5px', border: '1px solid #ccc' }}
                        >
                          <option value="open">open</option>
                          <option value="under-review">under-review</option>
                          <option value="resolved">resolved</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
