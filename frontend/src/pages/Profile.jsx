import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { INDIAN_CAR_DATABASE, VEHICLE_CATEGORIES } from '../assets/carDatabase';
import '../styles/dashboard.css';

export default function Profile() {
  const { user, updateUserState } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [ecName, setEcName] = useState(user?.emergencyContact?.name || '');
  const [ecPhone, setEcPhone] = useState(user?.emergencyContact?.phone || '');
  const [ecRelation, setEcRelation] = useState(user?.emergencyContact?.relation || 'Parent');
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState({ text: '', type: '' });

  const [vehicles, setVehicles] = useState([]);
  const [vCompany, setVCompany] = useState('');
  const [vModel, setVModel] = useState('');
  const [vCategory, setVCategory] = useState('Hatchback');
  const [vNumber, setVNumber] = useState('');
  const [vColor, setVColor] = useState('');
  const [vSeats, setVSeats] = useState(5);
  const [vehicleMsg, setVehicleMsg] = useState({ text: '', type: '' });

  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setEcName(user.emergencyContact?.name || '');
    setEcPhone(user.emergencyContact?.phone || '');
    setEcRelation(user.emergencyContact?.relation || 'Parent');

    api
      .get(`/reviews/user/${user.id}`)
      .then(({ data }) => setReviews(data || []))
      .catch(() => {});

    if (user.role === 'driver') {
      api
        .get('/vehicles/my')
        .then(({ data }) => setVehicles(data || []))
        .catch(() => {});
    }
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg({ text: '', type: '' });
    try {
      const { data } = await api.put('/auth/me', {
        name: name.trim(),
        phone: phone.trim(),
        emergencyContact: {
          name: ecName.trim(),
          phone: ecPhone.trim(),
          relation: ecRelation
        }
      });
      updateUserState(data.user);
      setProfileMsg({ text: 'Profile updated successfully!', type: 'success' });
    } catch (err) {
      setProfileMsg({
        text: err.response?.data?.message || 'Failed to update profile.',
        type: 'error'
      });
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMsg({ text: '', type: '' });
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword,
        newPassword
      });
      setPwdMsg({ text: data.message, type: 'success' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwdMsg({
        text: err.response?.data?.message || 'Failed to change password.',
        type: 'error'
      });
    }
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    setVehicleMsg({ text: '', type: '' });
    try {
      const { data } = await api.post('/vehicles', {
        company: vCompany,
        model: vModel,
        category: vCategory,
        vehicleNumber: vNumber.trim().toUpperCase(),
        color: vColor.trim(),
        seatingCapacity: Number(vSeats)
      });
      setVehicles((prev) => [data.vehicle, ...prev]);
      setVehicleMsg({ text: 'Vehicle added to your profile!', type: 'success' });
      setVCompany('');
      setVModel('');
      setVNumber('');
      setVColor('');
    } catch (err) {
      setVehicleMsg({
        text: err.response?.data?.message || 'Unable to add vehicle.',
        type: 'error'
      });
    }
  };

  const handleDeleteVehicle = async (id) => {
    if (!window.confirm('Delete this vehicle from your profile?')) return;
    try {
      await api.delete(`/vehicles/${id}`);
      setVehicles((prev) => prev.filter((v) => v._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Cannot delete vehicle.');
    }
  };

  const companies = Object.keys(INDIAN_CAR_DATABASE);
  const modelsForCompany = vCompany ? INDIAN_CAR_DATABASE[vCompany] || [] : [];

  return (
    <div>
      <section className="dashboard-hero">
        <h1>👤 My Profile</h1>
        <p>
          Account Role: <strong style={{ textTransform: 'capitalize' }}>{user?.role}</strong> &nbsp;|&nbsp;
          Rating:{' '}
          <strong>
            {user?.ratingCount > 0
              ? `⭐ ${user.avgRating.toFixed(1)} (${user.ratingCount} reviews)`
              : 'No ratings yet'}
          </strong>
        </p>
      </section>

      <main className="dashboard-container">
        <div className="profile-grid">
          {/* Account & Emergency Contact Form */}
          <div className="panel-card">
            <h2>Account Details</h2>
            {profileMsg.text && <div className={`ss-alert ${profileMsg.type}`}>{profileMsg.text}</div>}

            <form className="profile-form" onSubmit={handleProfileSave}>
              <label htmlFor="profName">Full Name</label>
              <input
                id="profName"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <label>Email Address</label>
              <input type="email" value={user?.email || ''} disabled style={{ backgroundColor: '#eef3fb' }} />

              <label htmlFor="profPhone">10-Digit Mobile Number</label>
              <input
                id="profPhone"
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />

              <h3 style={{ marginTop: '12px', marginBottom: '10px', fontSize: '16px' }}>
                Emergency Contact (Safety Hub)
              </h3>
              <label htmlFor="ecName">Contact Name</label>
              <input
                id="ecName"
                type="text"
                placeholder="e.g. Ramesh Kumar"
                value={ecName}
                onChange={(e) => setEcName(e.target.value)}
              />

              <label htmlFor="ecPhone">Contact Phone (10 digits)</label>
              <input
                id="ecPhone"
                type="tel"
                maxLength={10}
                placeholder="e.g. 9876543210"
                value={ecPhone}
                onChange={(e) => setEcPhone(e.target.value)}
              />

              <label htmlFor="ecRel">Relationship</label>
              <select id="ecRel" value={ecRelation} onChange={(e) => setEcRelation(e.target.value)}>
                <option value="Parent">Parent</option>
                <option value="Spouse / Partner">Spouse / Partner</option>
                <option value="Sibling">Sibling</option>
                <option value="Friend">Friend</option>
                <option value="Guardian">Guardian</option>
              </select>

              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                Save Profile Changes
              </button>
            </form>
          </div>

          {/* Change Password & Reviews */}
          <div>
            <div className="panel-card">
              <h2>🔒 Change Password</h2>
              {pwdMsg.text && <div className={`ss-alert ${pwdMsg.type}`}>{pwdMsg.text}</div>}

              <form className="profile-form" onSubmit={handlePasswordChange}>
                <label htmlFor="currPwd">Current Password</label>
                <input
                  id="currPwd"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />

                <label htmlFor="newPwd">New Password (min 6 chars)</label>
                <input
                  id="newPwd"
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />

                <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                  Update Password
                </button>
              </form>
            </div>

            <div className="panel-card">
              <h2>⭐ Ratings &amp; Reviews Received</h2>
              {reviews.length === 0 ? (
                <p style={{ color: '#777', fontSize: '14px' }}>
                  No ratings received yet. Completed rides allow drivers and travellers to rate each other.
                </p>
              ) : (
                reviews.map((r) => (
                  <div
                    key={r._id}
                    style={{
                      padding: '12px',
                      backgroundColor: '#f5f8ff',
                      borderRadius: '8px',
                      marginBottom: '10px',
                      fontSize: '14px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{r.fromUser?.name || 'User'}</strong>
                      <span>⭐ {r.rating} / 5</span>
                    </div>
                    {r.ride && (
                      <div style={{ fontSize: '12px', color: '#666', marginTop: '3px' }}>
                        Trip: {r.ride.fromDistrict} &rarr; {r.ride.toDistrict}
                      </div>
                    )}
                    {r.comment && <p style={{ marginTop: '6px', color: '#333' }}>{r.comment}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Driver Vehicle Management */}
        {user?.role === 'driver' && (
          <div className="panel-card" style={{ marginTop: '24px' }}>
            <h2>🚗 My Registered Vehicles</h2>
            {vehicleMsg.text && <div className={`ss-alert ${vehicleMsg.type}`}>{vehicleMsg.text}</div>}

            <form className="profile-form" onSubmit={handleAddVehicle} style={{ marginBottom: '24px' }}>
              <div className="offer-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                <div>
                  <label>Car Company</label>
                  <select
                    value={vCompany}
                    onChange={(e) => {
                      setVCompany(e.target.value);
                      setVModel('');
                    }}
                    required
                  >
                    <option value="">-- Select Company --</option>
                    {companies.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Car Model</label>
                  <select
                    value={vModel}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVModel(val);
                      const car = modelsForCompany.find((m) => m.model === val);
                      if (car) {
                        setVCategory(car.category);
                        setVSeats(car.defaultSeats);
                      }
                    }}
                    disabled={!vCompany}
                    required
                  >
                    <option value="">-- Select Model --</option>
                    {modelsForCompany.map((m) => (
                      <option key={m.model} value={m.model}>
                        {m.model}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Category</label>
                  <select value={vCategory} onChange={(e) => setVCategory(e.target.value)}>
                    {VEHICLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Vehicle Number</label>
                  <input
                    type="text"
                    placeholder="e.g. UP 75 AB 1234"
                    value={vNumber}
                    onChange={(e) => setVNumber(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label>Color (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. White"
                    value={vColor}
                    onChange={(e) => setVColor(e.target.value)}
                  />
                </div>

                <div>
                  <label>Seating Capacity</label>
                  <input
                    type="number"
                    min={2}
                    max={12}
                    value={vSeats}
                    onChange={(e) => setVSeats(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary">
                + Add Vehicle
              </button>
            </form>

            {vehicles.length === 0 ? (
              <p style={{ color: '#777' }}>No vehicles saved yet. Add one above or when posting a ride.</p>
            ) : (
              <div className="booking-grid">
                {vehicles.map((v) => (
                  <div key={v._id} className="booking-card">
                    <div>
                      <div className="booking-card-header">
                        <span className="vehicle-plate">{v.vehicleNumber}</span>
                        <span className="status-badge active">{v.category}</span>
                      </div>
                      <div className="booking-route">
                        {v.company} {v.model}
                      </div>
                      <div className="booking-detail-row">
                        <span>Seating Capacity:</span>
                        <strong>{v.seatingCapacity} Seater</strong>
                      </div>
                      {v.color && (
                        <div className="booking-detail-row">
                          <span>Color:</span>
                          <strong>{v.color}</strong>
                        </div>
                      )}
                    </div>
                    <div className="booking-card-actions">
                      <button
                        type="button"
                        className="btn-cancel-booking"
                        onClick={() => handleDeleteVehicle(v._id)}
                      >
                        Delete Vehicle
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
