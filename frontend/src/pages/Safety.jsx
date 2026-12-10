import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatTripDate } from '../components/RideCard';
import '../styles/safety.css';

const CHECKLIST_ITEMS = [
  '1. Valid Driving Licence & Photo ID carried',
  '2. Vehicle Registration Certificate (RC) & PUC valid',
  '3. Active Vehicle Insurance policy available',
  '4. Fuel / Battery charge sufficient for full trip',
  '5. Tyres condition, pressure & brakes inspected',
  '6. Emergency First-Aid Kit & Spare Tyre / Tools present'
];

export default function Safety() {
  const { user, updateUserState } = useAuth();
  const [activeTab, setActiveTab] = useState(user?.role === 'driver' ? 'driver' : 'passenger');

  // SOS modal state
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sosTarget, setSosTarget] = useState(null);
  const [passengerSosOpen, setPassengerSosOpen] = useState(false);
  const [driverSosOpen, setDriverSosOpen] = useState(false);

  // Emergency contact state (persisted in MongoDB when logged in)
  const [ecName, setEcName] = useState(user?.emergencyContact?.name || '');
  const [ecPhone, setEcPhone] = useState(user?.emergencyContact?.phone || '');
  const [ecRelation, setEcRelation] = useState(user?.emergencyContact?.relation || 'Parent');
  const [editingContact, setEditingContact] = useState(!user?.emergencyContact?.phone);
  const [contactFeedback, setContactFeedback] = useState({ text: '', type: '' });

  // Checklist (persisted in MongoDB when logged in)
  const [checklist, setChecklist] = useState(
    user?.safetyChecklist?.length === 6 ? user.safetyChecklist : [false, false, false, false, false, false]
  );

  // Real trips/bookings/reports from MongoDB
  const [passengerBookings, setPassengerBookings] = useState([]);
  const [selectedBookingIdx, setSelectedBookingIdx] = useState(0);
  const [driverRides, setDriverRides] = useState([]);
  const [selectedRideIdx, setSelectedRideIdx] = useState(0);
  const [driverPassengers, setDriverPassengers] = useState([]);
  const [shareFeedback, setShareFeedback] = useState({ text: '', type: '' });

  // Complaints / Safety reports from MongoDB
  const [reports, setReports] = useState([]);
  const [pRepCat, setPRepCat] = useState('Reckless / Dangerous Driving');
  const [pRepRef, setPRepRef] = useState('');
  const [pRepDesc, setPRepDesc] = useState('');
  const [pRepMsg, setPRepMsg] = useState({ text: '', type: '' });

  const [dRepCat, setDRepCat] = useState('Inappropriate / Abusive Behaviour');
  const [dRepRef, setDRepRef] = useState('');
  const [dRepDesc, setDRepDesc] = useState('');
  const [dRepMsg, setDRepMsg] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!user) return;
    setActiveTab(user.role === 'driver' ? 'driver' : 'passenger');
    setEcName(user.emergencyContact?.name || '');
    setEcPhone(user.emergencyContact?.phone || '');
    setEcRelation(user.emergencyContact?.relation || 'Parent');
    setEditingContact(!user.emergencyContact?.phone);
    if (Array.isArray(user.safetyChecklist) && user.safetyChecklist.length === 6) {
      setChecklist(user.safetyChecklist);
    }

    api
      .get('/complaints/my')
      .then(({ data }) => setReports(data || []))
      .catch(() => {});

    if (user.role === 'traveller') {
      api
        .get('/bookings/my')
        .then(({ data }) => setPassengerBookings(data || []))
        .catch(() => {});
    } else if (user.role === 'driver') {
      api
        .get('/rides/my')
        .then(({ data }) => setDriverRides(data || []))
        .catch(() => {});
      api
        .get('/bookings/driver')
        .then(({ data }) =>
          setDriverPassengers((data || []).filter((b) => ['confirmed', 'pending'].includes(b.status)))
        )
        .catch(() => {});
    }
  }, [user]);

  const handleSaveEmergencyContact = async (e) => {
    e.preventDefault();
    setContactFeedback({ text: '', type: '' });
    if (!user) {
      setContactFeedback({ text: 'Please log in to save your emergency contact in your account.', type: 'error' });
      return;
    }
    if (ecName.trim().length < 2 || !/^[0-9]{10}$/.test(ecPhone.trim())) {
      setContactFeedback({ text: 'Enter a valid name and 10-digit mobile number.', type: 'error' });
      return;
    }
    try {
      const { data } = await api.put('/auth/me', {
        emergencyContact: { name: ecName.trim(), phone: ecPhone.trim(), relation: ecRelation }
      });
      updateUserState(data.user);
      setEditingContact(false);
      setContactFeedback({ text: 'Emergency contact saved to your MongoDB profile!', type: 'success' });
    } catch (err) {
      setContactFeedback({
        text: err.response?.data?.message || 'Unable to save emergency contact.',
        type: 'error'
      });
    }
  };

  const handleToggleChecklist = async (index) => {
    const next = checklist.map((v, i) => (i === index ? !v : v));
    setChecklist(next);
    if (user) {
      try {
        const { data } = await api.put('/auth/me', { safetyChecklist: next });
        updateUserState(data.user);
      } catch {
        // ignore silently
      }
    }
  };

  const handleResetChecklist = async () => {
    if (!window.confirm('Reset vehicle safety checklist for a new trip?')) return;
    const reset = [false, false, false, false, false, false];
    setChecklist(reset);
    if (user) {
      try {
        const { data } = await api.put('/auth/me', { safetyChecklist: reset });
        updateUserState(data.user);
      } catch {
        // ignore
      }
    }
  };

  const selectedBooking = passengerBookings[selectedBookingIdx];
  const selectedRide = driverRides[selectedRideIdx];

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setShareFeedback({ text: 'Trip details copied to clipboard!', type: 'success' });
    } catch {
      setShareFeedback({ text: 'Unable to copy automatically. Please copy manually.', type: 'error' });
    }
    setTimeout(() => setShareFeedback({ text: '', type: '' }), 3000);
  };

  const handleShare = async (title, text) => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
        return;
      } catch {
        // fall back to clipboard
      }
    }
    await copyText(text);
  };

  const handleReportSubmit = async (e, reportType) => {
    e.preventDefault();
    const isPassenger = reportType === 'Passenger Report';
    const setMsg = isPassenger ? setPRepMsg : setDRepMsg;
    setMsg({ text: '', type: '' });

    if (!user) {
      setMsg({ text: 'Please log in to submit a safety report.', type: 'error' });
      return;
    }

    const category = isPassenger ? pRepCat : dRepCat;
    const reference = (isPassenger ? pRepRef : dRepRef).trim();
    const description = (isPassenger ? pRepDesc : dRepDesc).trim();

    try {
      const { data } = await api.post('/complaints', {
        reportType,
        category,
        reference,
        description
      });
      setReports((prev) => [data.complaint, ...prev]);
      setMsg({ text: data.message, type: 'success' });
      if (isPassenger) {
        setPRepRef('');
        setPRepDesc('');
      } else {
        setDRepRef('');
        setDRepDesc('');
      }
    } catch (err) {
      setMsg({
        text: err.response?.data?.message || 'Unable to submit safety report.',
        type: 'error'
      });
    }
  };

  const completedChecklistCount = checklist.filter(Boolean).length;
  const checklistPct = Math.round((completedChecklistCount / 6) * 100);
  const savedEc = user?.emergencyContact?.phone ? user.emergencyContact : null;

  return (
    <div>
      {/* Safety Hero */}
      <section className="safety-hero">
        <h1>🛡️ Safety &amp; Security Center</h1>
        <p>
          Your protection is our priority. Explore dedicated safety safeguards,
          emergency tools, and verified ride information for both passengers and drivers.
        </p>
      </section>

      <main className="safety-container">
        <div className="academic-disclaimer-box">
          <div className="disclaimer-header">
            <span>⚠️</span>
            <strong>Safety &amp; Emergency Protocol Notice</strong>
          </div>
          <p>
            Emergency SOS options launch your device dialler using <code>tel:112</code>; web browsers
            cannot place phone calls autonomously. Your emergency contacts, vehicle safety checklist,
            and submitted safety reports are stored securely in MongoDB when logged in.
          </p>
        </div>

        {/* Role Toggle Tabs */}
        <div className="safety-tabs-nav">
          <button
            type="button"
            className={`safety-tab-btn ${activeTab === 'passenger' ? 'active' : ''}`}
            onClick={() => setActiveTab('passenger')}
          >
            🧑‍💼 Passenger Safety Hub
          </button>
          <button
            type="button"
            className={`safety-tab-btn ${activeTab === 'driver' ? 'active' : ''}`}
            onClick={() => setActiveTab('driver')}
          >
            🚗 Driver Safety Hub
          </button>
        </div>

        {/* PANE 1: PASSENGER SAFETY HUB */}
        {activeTab === 'passenger' && (
          <div className="safety-grid">
            {/* 1. SOS Card */}
            <div className="safety-card card-sos">
              <div className="card-header">
                <span className="card-icon">🚨</span>
                <div>
                  <h2>Emergency SOS (Helpline 112)</h2>
                  <p className="card-subtitle">Immediate assistance during critical situations</p>
                </div>
              </div>
              <p className="card-desc">
                If you ever feel unsafe or face an emergency during your ride, press the button below.
                A confirmation dialog will appear first to prevent accidental triggers.
              </p>
              <button
                type="button"
                className="btn-sos-trigger"
                onClick={() => {
                  setSosTarget('passenger');
                  setSosModalOpen(true);
                }}
              >
                🚨 Trigger Emergency SOS
              </button>

              {passengerSosOpen && (
                <div className="sos-action-panel">
                  <div className="sos-active-badge">⚠️ EMERGENCY ASSISTANCE ACTIVATED</div>
                  <p className="sos-instructions">
                    Tap below to launch your phone dialler:
                  </p>
                  <div className="sos-call-actions">
                    <a href="tel:112" className="btn-dial-112">
                      📞 Call National Emergency Helpline 112
                    </a>
                    {savedEc && (
                      <a href={`tel:${savedEc.phone}`} className="btn-dial-contact">
                        📞 Call Saved Contact ({savedEc.name})
                      </a>
                    )}
                  </div>
                  <div className="emergency-quick-details">
                    <h4>📋 Quick Details for Dispatcher:</h4>
                    <p><strong>Passenger:</strong> {user?.name || 'Guest'}</p>
                    {selectedBooking?.ride && (
                      <>
                        <p><strong>Driver:</strong> {selectedBooking.ride.driver?.name}</p>
                        <p>
                          <strong>Vehicle:</strong> {selectedBooking.ride.vehicle?.company}{' '}
                          {selectedBooking.ride.vehicle?.model} ({selectedBooking.ride.vehicle?.vehicleNumber})
                        </p>
                        <p>
                          <strong>Route:</strong> {selectedBooking.ride.fromDistrict} &rarr;{' '}
                          {selectedBooking.ride.toDistrict}
                        </p>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn-close-sos"
                    onClick={() => setPassengerSosOpen(false)}
                  >
                    Close Emergency Panel
                  </button>
                </div>
              )}
            </div>

            {/* 2. Emergency Contact */}
            <div className="safety-card">
              <div className="card-header">
                <span className="card-icon">👥</span>
                <div>
                  <h2>Emergency Contact</h2>
                  <p className="card-subtitle">Trusted contact saved in your account</p>
                </div>
              </div>
              <p className="card-desc">
                Save a trusted family member or friend. In an emergency, you can call them directly with one click.
              </p>

              {savedEc && !editingContact ? (
                <div className="saved-contact-box">
                  <div className="contact-info-row">
                    <strong>{savedEc.name}</strong>
                    <span className="relation-badge">{savedEc.relation}</span>
                  </div>
                  <p className="contact-phone">📱 +91 {savedEc.phone}</p>
                  <div className="contact-card-actions">
                    <a href={`tel:${savedEc.phone}`} className="btn-call-contact-action">
                      📞 Call Contact
                    </a>
                    <button
                      type="button"
                      className="btn-edit-contact"
                      onClick={() => setEditingContact(true)}
                    >
                      ✏️ Edit
                    </button>
                  </div>
                </div>
              ) : (
                <form className="safety-form" onSubmit={handleSaveEmergencyContact}>
                  <label>Contact Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Kumar"
                    value={ecName}
                    onChange={(e) => setEcName(e.target.value)}
                    required
                  />
                  <label>10-Digit Mobile Number</label>
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={ecPhone}
                    onChange={(e) => setEcPhone(e.target.value)}
                    required
                  />
                  <label>Relationship</label>
                  <select value={ecRelation} onChange={(e) => setEcRelation(e.target.value)}>
                    <option value="Parent">Parent</option>
                    <option value="Spouse / Partner">Spouse / Partner</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Friend">Friend</option>
                    <option value="Guardian">Guardian</option>
                  </select>
                  <button type="submit" className="btn-primary-action">
                    💾 Save Emergency Contact
                  </button>
                </form>
              )}

              {contactFeedback.text && (
                <div className={`ss-alert ${contactFeedback.type}`} style={{ marginTop: '12px' }}>
                  {contactFeedback.text}
                </div>
              )}
            </div>

            {/* 3. Share Trip Details */}
            <div className="safety-card">
              <div className="card-header">
                <span className="card-icon">📤</span>
                <div>
                  <h2>Share Trip Details</h2>
                  <p className="card-subtitle">Keep friends and family informed</p>
                </div>
              </div>
              <p className="card-desc">
                Share your itinerary, vehicle number, and driver details with trusted contacts.
              </p>

              {passengerBookings.length === 0 ? (
                <div className="trip-preview-box">
                  <p>
                    {user
                      ? 'You have no booked rides yet. Book a trip to share live booking details.'
                      : 'Log in as a Traveller to load your booked trips here.'}
                  </p>
                  <Link to="/trips" style={{ color: '#1769ff', fontWeight: 'bold' }}>
                    Browse Available Trips &rarr;
                  </Link>
                </div>
              ) : (
                <>
                  <label><strong>Select Booked Trip to Share:</strong></label>
                  <select
                    className="safety-select"
                    value={selectedBookingIdx}
                    onChange={(e) => setSelectedBookingIdx(Number(e.target.value))}
                  >
                    {passengerBookings.map((bk, idx) => (
                      <option key={bk._id} value={idx}>
                        {bk.ride?.fromDistrict} to {bk.ride?.toDistrict} (Driver: {bk.ride?.driver?.name} -{' '}
                        {formatTripDate(bk.ride?.date)})
                      </option>
                    ))}
                  </select>

                  {selectedBooking?.ride && (
                    <>
                      <div className="trip-preview-box">
                        <p>
                          <strong>Route:</strong> {selectedBooking.ride.fromDistrict} &rarr;{' '}
                          {selectedBooking.ride.toDistrict}
                        </p>
                        <p>
                          <strong>Driver:</strong> {selectedBooking.ride.driver?.name}
                        </p>
                        <p>
                          <strong>Vehicle:</strong> {selectedBooking.ride.vehicle?.company}{' '}
                          {selectedBooking.ride.vehicle?.model} ({selectedBooking.ride.vehicle?.vehicleNumber})
                        </p>
                        <p>
                          <strong>Departure:</strong> {formatTripDate(selectedBooking.ride.date)} at{' '}
                          {selectedBooking.ride.time}
                        </p>
                      </div>

                      <div className="share-actions-row">
                        <button
                          type="button"
                          className="btn-share-main"
                          onClick={() =>
                            handleShare(
                              'Sasta Safar Trip Details',
                              `Sasta Safar Trip: ${selectedBooking.ride.fromDistrict} to ${selectedBooking.ride.toDistrict}, Driver: ${selectedBooking.ride.driver?.name} (+91 ${selectedBooking.ride.driver?.phone}), Vehicle: ${selectedBooking.ride.vehicle?.vehicleNumber}, Departure: ${formatTripDate(selectedBooking.ride.date)} at ${selectedBooking.ride.time}`
                            )
                          }
                        >
                          📲 Share Trip Info
                        </button>
                        <button
                          type="button"
                          className="btn-copy-main"
                          onClick={() =>
                            copyText(
                              `Sasta Safar Trip: ${selectedBooking.ride.fromDistrict} to ${selectedBooking.ride.toDistrict}, Driver: ${selectedBooking.ride.driver?.name} (+91 ${selectedBooking.ride.driver?.phone}), Vehicle: ${selectedBooking.ride.vehicle?.vehicleNumber}, Departure: ${formatTripDate(selectedBooking.ride.date)} at ${selectedBooking.ride.time}`
                            )
                          }
                        >
                          📋 Copy to Clipboard
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}

              {shareFeedback.text && (
                <div className={`ss-alert ${shareFeedback.type}`} style={{ marginTop: '12px' }}>
                  {shareFeedback.text}
                </div>
              )}
            </div>

            {/* 4. Driver Info Card */}
            <div className="safety-card">
              <div className="card-header">
                <span className="card-icon">🔍</span>
                <div>
                  <h2>Driver Verification Info</h2>
                  <p className="card-subtitle">Transparent ride credentials</p>
                </div>
              </div>
              <p className="card-desc">
                Always verify driver details and vehicle registration number before entering any car.
              </p>
              <div className="driver-profile-card">
                <div className="driver-profile-header">
                  <div className="driver-avatar">👤</div>
                  <div>
                    <h3>{selectedBooking?.ride?.driver?.name || 'Select a booked ride'}</h3>
                    <p className="driver-phone">
                      {selectedBooking?.ride?.driver?.phone
                        ? `📱 +91 ${selectedBooking.ride.driver.phone}`
                        : 'Phone shown on active bookings'}
                    </p>
                  </div>
                </div>
                {selectedBooking?.ride && (
                  <div className="driver-details-list">
                    <p>
                      <strong>Vehicle Model:</strong> {selectedBooking.ride.vehicle?.company}{' '}
                      {selectedBooking.ride.vehicle?.model}
                    </p>
                    <p>
                      <strong>Registration Number:</strong>{' '}
                      <span className="vehicle-plate">{selectedBooking.ride.vehicle?.vehicleNumber}</span>
                    </p>
                    <p>
                      <strong>Community Rating:</strong>{' '}
                      {selectedBooking.ride.driver?.ratingCount > 0
                        ? `⭐ ${selectedBooking.ride.driver.avgRating.toFixed(1)} / 5.0 (${selectedBooking.ride.driver.ratingCount} reviews)`
                        : 'New Driver'}
                    </p>
                  </div>
                )}
                <div className="verification-badge-box">
                  <div className="badge-status-line">
                    <span className="status-indicator-blue">●</span>
                    <strong>Verification Status: Account &amp; Mobile Registered</strong>
                  </div>
                  <p className="verification-disclaimer">
                    ℹ️ Note: Government transport API integration (DigiLocker / VAHAN) is outside the current version scope.
                  </p>
                </div>
              </div>
            </div>

            {/* 5. Passenger Safety Report */}
            <div className="safety-card card-full-width">
              <div className="card-header">
                <span className="card-icon">🚩</span>
                <div>
                  <h2>Report a Safety Concern</h2>
                  <p className="card-subtitle">Submit safety issues or suspicious behaviour to Admins</p>
                </div>
              </div>

              <form className="safety-form grid-form" onSubmit={(e) => handleReportSubmit(e, 'Passenger Report')}>
                <div>
                  <label>Issue Category</label>
                  <select value={pRepCat} onChange={(e) => setPRepCat(e.target.value)} required>
                    <option value="Reckless / Dangerous Driving">Reckless / Dangerous Driving</option>
                    <option value="Unapproved Route Deviation">Unapproved Route Deviation</option>
                    <option value="Inappropriate Behaviour / Harassment">Inappropriate Behaviour / Harassment</option>
                    <option value="Vehicle Condition / Safety Hazard">Vehicle Condition / Safety Hazard</option>
                    <option value="Fare Overcharge Dispute">Fare Overcharge Dispute</option>
                    <option value="Other Safety Issue">Other Safety Issue</option>
                  </select>
                </div>

                <div>
                  <label>Driver / Booking Reference</label>
                  <input
                    type="text"
                    placeholder="e.g. Booking #BK123456 or Driver Name"
                    value={pRepRef}
                    onChange={(e) => setPRepRef(e.target.value)}
                    required
                  />
                </div>

                <div className="full-col">
                  <label>Detailed Description</label>
                  <textarea
                    rows={3}
                    placeholder="Please describe what happened, including time and location..."
                    value={pRepDesc}
                    onChange={(e) => setPRepDesc(e.target.value)}
                    required
                  />
                </div>

                <div className="full-col">
                  <button type="submit" className="btn-report-submit">
                    🚩 Submit Safety Report
                  </button>
                </div>
              </form>

              {pRepMsg.text && (
                <div className={`ss-alert ${pRepMsg.type}`} style={{ marginTop: '12px' }}>
                  {pRepMsg.text}
                </div>
              )}

              <div className="submitted-reports-section">
                <h3>Your Logged Safety Reports</h3>
                <div className="reports-history-list">
                  {reports.filter((r) => r.reportType === 'Passenger Report').length === 0 ? (
                    <p className="empty-state">No safety reports submitted yet.</p>
                  ) : (
                    reports
                      .filter((r) => r.reportType === 'Passenger Report')
                      .map((rep) => (
                        <div key={rep._id} className="report-record-card">
                          <div className="report-record-header">
                            <span className="report-category-badge">{rep.category}</span>
                            <span className="report-timestamp">
                              #{rep.reportCode} • Status: <strong>{rep.status}</strong> •{' '}
                              {new Date(rep.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p><strong>Reference:</strong> {rep.reference}</p>
                          <p><strong>Details:</strong> {rep.description}</p>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PANE 2: DRIVER SAFETY HUB */}
        {activeTab === 'driver' && (
          <div className="safety-grid">
            {/* 1. Driver SOS */}
            <div className="safety-card card-sos">
              <div className="card-header">
                <span className="card-icon">🚨</span>
                <div>
                  <h2>Driver Emergency SOS (Helpline 112)</h2>
                  <p className="card-subtitle">Emergency support for road safety and personal security</p>
                </div>
              </div>
              <p className="card-desc">
                If you encounter road rage, passenger threats, highway breakdown, or an accident, press the SOS button.
              </p>
              <button
                type="button"
                className="btn-sos-trigger"
                onClick={() => {
                  setSosTarget('driver');
                  setSosModalOpen(true);
                }}
              >
                🚨 Trigger Driver Emergency SOS
              </button>

              {driverSosOpen && (
                <div className="sos-action-panel">
                  <div className="sos-active-badge">⚠️ DRIVER EMERGENCY ASSISTANCE ACTIVATED</div>
                  <div className="sos-call-actions">
                    <a href="tel:112" className="btn-dial-112">
                      📞 Call National Emergency Helpline 112
                    </a>
                    {savedEc && (
                      <a href={`tel:${savedEc.phone}`} className="btn-dial-contact">
                        📞 Call Saved Contact ({savedEc.name})
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn-close-sos"
                    onClick={() => setDriverSosOpen(false)}
                  >
                    Close Emergency Panel
                  </button>
                </div>
              )}
            </div>

            {/* 2. Driver Emergency Contact */}
            <div className="safety-card">
              <div className="card-header">
                <span className="card-icon">👥</span>
                <div>
                  <h2>Driver Emergency Contact</h2>
                  <p className="card-subtitle">Stored in your MongoDB profile</p>
                </div>
              </div>
              {savedEc && !editingContact ? (
                <div className="saved-contact-box">
                  <div className="contact-info-row">
                    <strong>{savedEc.name}</strong>
                    <span className="relation-badge">{savedEc.relation}</span>
                  </div>
                  <p className="contact-phone">📱 +91 {savedEc.phone}</p>
                  <div className="contact-card-actions">
                    <a href={`tel:${savedEc.phone}`} className="btn-call-contact-action">
                      📞 Call Contact
                    </a>
                    <button
                      type="button"
                      className="btn-edit-contact"
                      onClick={() => setEditingContact(true)}
                    >
                      ✏️ Edit
                    </button>
                  </div>
                </div>
              ) : (
                <form className="safety-form" onSubmit={handleSaveEmergencyContact}>
                  <label>Contact Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Suman Sharma"
                    value={ecName}
                    onChange={(e) => setEcName(e.target.value)}
                    required
                  />
                  <label>10-Digit Mobile Number</label>
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="e.g. 9812345678"
                    value={ecPhone}
                    onChange={(e) => setEcPhone(e.target.value)}
                    required
                  />
                  <label>Relationship</label>
                  <select value={ecRelation} onChange={(e) => setEcRelation(e.target.value)}>
                    <option value="Spouse / Partner">Spouse / Partner</option>
                    <option value="Parent">Parent</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Friend">Friend</option>
                    <option value="Colleague">Colleague</option>
                  </select>
                  <button type="submit" className="btn-primary-action">
                    💾 Save Emergency Contact
                  </button>
                </form>
              )}
              {contactFeedback.text && (
                <div className={`ss-alert ${contactFeedback.type}`} style={{ marginTop: '12px' }}>
                  {contactFeedback.text}
                </div>
              )}
            </div>

            {/* 3. Share Route Info */}
            <div className="safety-card">
              <div className="card-header">
                <span className="card-icon">🗺️</span>
                <div>
                  <h2>Share Route &amp; Trip Info</h2>
                  <p className="card-subtitle">Share your travel schedule with family</p>
                </div>
              </div>
              {driverRides.length === 0 ? (
                <div className="trip-preview-box">
                  <p>No posted rides found. Post a ride first to share its route details.</p>
                </div>
              ) : (
                <>
                  <select
                    className="safety-select"
                    value={selectedRideIdx}
                    onChange={(e) => setSelectedRideIdx(Number(e.target.value))}
                  >
                    {driverRides.map((r, idx) => (
                      <option key={r._id} value={idx}>
                        {r.fromDistrict} to {r.toDistrict} ({formatTripDate(r.date)} - {r.vehicle?.vehicleNumber})
                      </option>
                    ))}
                  </select>
                  {selectedRide && (
                    <>
                      <div className="trip-preview-box">
                        <p><strong>Route:</strong> {selectedRide.fromDistrict} &rarr; {selectedRide.toDistrict}</p>
                        <p><strong>Vehicle:</strong> {selectedRide.vehicle?.vehicleNumber}</p>
                        <p><strong>Date:</strong> {formatTripDate(selectedRide.date)} at {selectedRide.time}</p>
                      </div>
                      <div className="share-actions-row">
                        <button
                          type="button"
                          className="btn-share-main"
                          onClick={() =>
                            handleShare(
                              'Sasta Safar Driver Schedule',
                              `Driver: ${user?.name}, Vehicle: ${selectedRide.vehicle?.vehicleNumber}, Route: ${selectedRide.fromDistrict} to ${selectedRide.toDistrict}, Date: ${formatTripDate(selectedRide.date)} at ${selectedRide.time}`
                            )
                          }
                        >
                          📲 Share Route Details
                        </button>
                        <button
                          type="button"
                          className="btn-copy-main"
                          onClick={() =>
                            copyText(
                              `Driver: ${user?.name}, Vehicle: ${selectedRide.vehicle?.vehicleNumber}, Route: ${selectedRide.fromDistrict} to ${selectedRide.toDistrict}, Date: ${formatTripDate(selectedRide.date)} at ${selectedRide.time}`
                            )
                          }
                        >
                          📋 Copy Route Details
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>

            {/* 4. Pre-Trip Checklist */}
            <div className="safety-card">
              <div className="card-header">
                <span className="card-icon">🔧</span>
                <div>
                  <h2>Pre-Trip Vehicle Safety Checklist</h2>
                  <p className="card-subtitle">Complete inspection before starting your ride</p>
                </div>
              </div>
              <div className="checklist-progress-container">
                <div className="progress-label">
                  <span>Checklist: {completedChecklistCount} of 6 items completed</span>
                  <span className={completedChecklistCount === 6 ? 'badge-complete' : 'badge-incomplete'}>
                    {completedChecklistCount === 6
                      ? 'Ready for Safe Journey'
                      : `Incomplete (${6 - completedChecklistCount} left)`}
                  </span>
                </div>
                <div className="progress-bar-track">
                  <div
                    className={`progress-bar-fill ${completedChecklistCount === 6 ? 'all-checked' : ''}`}
                    style={{ width: `${checklistPct}%` }}
                  />
                </div>
              </div>

              <div className="checklist-items-list">
                {CHECKLIST_ITEMS.map((label, idx) => (
                  <label key={label} className={`check-item ${checklist[idx] ? 'completed' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checklist[idx]}
                      onChange={() => handleToggleChecklist(idx)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="checklist-actions">
                <button type="button" className="btn-secondary-action" onClick={handleResetChecklist}>
                  🔄 Reset Checklist
                </button>
              </div>
            </div>

            {/* 5. Confirmed Passengers */}
            <div className="safety-card card-full-width">
              <div className="card-header">
                <span className="card-icon">👥</span>
                <div>
                  <h2>Passenger Information (Driver View)</h2>
                  <p className="card-subtitle">Verified passenger bookings for your offered rides</p>
                </div>
              </div>
              <div className="privacy-note">
                🔒 <strong>Privacy Protection:</strong> Only essential booking names, requested seat counts, and trip routes are shown.
              </div>
              <div className="passenger-booking-grid">
                {driverPassengers.length === 0 ? (
                  <p className="empty-state">No active passenger bookings for your rides right now.</p>
                ) : (
                  driverPassengers.map((bk) => (
                    <div key={bk._id} className="passenger-mini-card">
                      <div className="passenger-mini-header">
                        <span className="passenger-name-title">{bk.passengerName}</span>
                        <span className={`status-tag ${bk.status}`}>{bk.status}</span>
                      </div>
                      <p><strong>Booking Ref:</strong> #{bk.bookingCode}</p>
                      <p><strong>Route:</strong> {bk.ride?.fromDistrict} &rarr; {bk.ride?.toDistrict}</p>
                      <p><strong>Seats:</strong> {bk.seatsBooked} Seat(s)</p>
                      <p><strong>Date:</strong> {formatTripDate(bk.ride?.date)} | {bk.ride?.time}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 6. Driver Safety Report */}
            <div className="safety-card card-full-width">
              <div className="card-header">
                <span className="card-icon">🚩</span>
                <div>
                  <h2>Report Inappropriate Passenger Behaviour</h2>
                  <p className="card-subtitle">Log passenger safety violations or misconduct</p>
                </div>
              </div>

              <form className="safety-form grid-form" onSubmit={(e) => handleReportSubmit(e, 'Driver Report')}>
                <div>
                  <label>Violation Category</label>
                  <select value={dRepCat} onChange={(e) => setDRepCat(e.target.value)} required>
                    <option value="Inappropriate / Abusive Behaviour">Inappropriate / Abusive Behaviour</option>
                    <option value="Refusal to Pay Agreed Share">Refusal to Pay Agreed Share</option>
                    <option value="Smoking / Alcohol inside Vehicle">Smoking / Alcohol inside Vehicle</option>
                    <option value="Distracting Driver / Safety Threat">Distracting Driver / Safety Threat</option>
                    <option value="Passenger No-show Without Notice">Passenger No-show Without Notice</option>
                    <option value="Other Misconduct">Other Misconduct</option>
                  </select>
                </div>

                <div>
                  <label>Passenger Name / Booking Reference</label>
                  <input
                    type="text"
                    placeholder="e.g. Booking #BK123456 or Passenger Name"
                    value={dRepRef}
                    onChange={(e) => setDRepRef(e.target.value)}
                    required
                  />
                </div>

                <div className="full-col">
                  <label>Incident Details</label>
                  <textarea
                    rows={3}
                    placeholder="Describe the passenger's behaviour or violation in detail..."
                    value={dRepDesc}
                    onChange={(e) => setDRepDesc(e.target.value)}
                    required
                  />
                </div>

                <div className="full-col">
                  <button type="submit" className="btn-report-submit">
                    🚩 Submit Driver Safety Report
                  </button>
                </div>
              </form>

              {dRepMsg.text && (
                <div className={`ss-alert ${dRepMsg.type}`} style={{ marginTop: '12px' }}>
                  {dRepMsg.text}
                </div>
              )}

              <div className="submitted-reports-section">
                <h3>Your Logged Driver Safety Reports</h3>
                <div className="reports-history-list">
                  {reports.filter((r) => r.reportType === 'Driver Report').length === 0 ? (
                    <p className="empty-state">No driver reports submitted yet.</p>
                  ) : (
                    reports
                      .filter((r) => r.reportType === 'Driver Report')
                      .map((rep) => (
                        <div key={rep._id} className="report-record-card">
                          <div className="report-record-header">
                            <span className="report-category-badge">{rep.category}</span>
                            <span className="report-timestamp">
                              #{rep.reportCode} • Status: <strong>{rep.status}</strong> •{' '}
                              {new Date(rep.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p><strong>Reference:</strong> {rep.reference}</p>
                          <p><strong>Details:</strong> {rep.description}</p>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* SOS Confirmation Modal */}
      {sosModalOpen && (
        <div className="safety-modal-overlay">
          <div className="safety-modal-card">
            <div className="modal-alert-icon">⚠️</div>
            <h3>Confirm Emergency Action</h3>
            <p>
              Are you sure you want to trigger emergency assistance? This will display immediate options
              to dial India&apos;s National Emergency Helpline (112) and your saved emergency contact.
            </p>
            <div className="modal-btn-row">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => {
                  setSosModalOpen(false);
                  setSosTarget(null);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-modal-confirm"
                onClick={() => {
                  setSosModalOpen(false);
                  if (sosTarget === 'passenger') setPassengerSosOpen(true);
                  if (sosTarget === 'driver') setDriverSosOpen(true);
                  setSosTarget(null);
                }}
              >
                Yes, I Need Emergency Help
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
