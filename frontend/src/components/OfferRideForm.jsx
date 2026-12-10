import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  INDIAN_CAR_DATABASE,
  VEHICLE_CATEGORIES,
  calculateEstimatedFare
} from '../assets/carDatabase';

export default function OfferRideForm({ onRideCreated }) {
  const { user } = useAuth();
  const companies = useMemo(() => Object.keys(INDIAN_CAR_DATABASE), []);

  const [savedVehicles, setSavedVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');

  const [companySearch, setCompanySearch] = useState('');
  const [company, setCompany] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [model, setModel] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [category, setCategory] = useState('Hatchback');
  const [totalSeats, setTotalSeats] = useState('5');
  const [availableSeats, setAvailableSeats] = useState('3');
  const [fromDistrict, setFromDistrict] = useState('');
  const [toDistrict, setToDistrict] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [distanceKm, setDistanceKm] = useState('200');
  const [customPrice, setCustomPrice] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user?.role === 'driver') {
      api
        .get('/vehicles/my')
        .then(({ data }) => setSavedVehicles(data || []))
        .catch(() => {});
    }
  }, [user]);

  const filteredCompanies = useMemo(() => {
    const q = companySearch.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) => c.toLowerCase().includes(q));
  }, [companies, companySearch]);

  const availableModels = useMemo(() => {
    if (!company || !INDIAN_CAR_DATABASE[company]) return [];
    const q = modelSearch.trim().toLowerCase();
    const list = INDIAN_CAR_DATABASE[company];
    if (!q) return list;
    return list.filter((m) => m.model.toLowerCase().includes(q));
  }, [company, modelSearch]);

  const estimatedFare = useMemo(
    () => calculateEstimatedFare(distanceKm, category),
    [distanceKm, category]
  );

  const handleSavedVehicleSelect = (e) => {
    const vId = e.target.value;
    setSelectedVehicleId(vId);
    if (!vId) return;
    const found = savedVehicles.find((v) => v._id === vId);
    if (found) {
      setCompany(found.company);
      setCompanySearch(found.company);
      setModel(found.model);
      setModelSearch(found.model);
      setVehicleNumber(found.vehicleNumber);
      setCategory(found.category);
      setTotalSeats(String(found.seatingCapacity || 5));
    }
  };

  const handleCompanyChange = (selectedComp) => {
    setSelectedVehicleId('');
    setCompany(selectedComp);
    setCompanySearch(selectedComp);
    setModel('');
    setModelSearch('');
  };

  const handleModelChange = (selectedModel) => {
    setSelectedVehicleId('');
    setModel(selectedModel);
    setModelSearch(selectedModel);
    const list = INDIAN_CAR_DATABASE[company] || [];
    const car = list.find((m) => m.model === selectedModel);
    if (car) {
      setCategory(car.category);
      setTotalSeats(String(car.defaultSeats));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!company || !model || !vehicleNumber.trim()) {
      setError('Please select car company, model, and enter vehicle registration number.');
      return;
    }
    if (!fromDistrict.trim() || !toDistrict.trim() || !date || !time) {
      setError('Please fill in Starting City, Destination City, Travel Date, and Departure Time.');
      return;
    }

    const seatsNum = parseInt(availableSeats, 10);
    if (!seatsNum || seatsNum < 1) {
      setError('Available seats to offer must be at least 1.');
      return;
    }

    const finalPrice = customPrice ? Number(customPrice) : estimatedFare;

    setSubmitting(true);
    try {
      const payload = {
        vehicleId: selectedVehicleId || undefined,
        company,
        model,
        category,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        seatingCapacity: Number(totalSeats),
        fromDistrict: fromDistrict.trim(),
        toDistrict: toDistrict.trim(),
        date,
        time,
        distanceKm: Number(distanceKm),
        totalSeats: seatsNum,
        pricePerSeat: finalPrice
      };

      const { data } = await api.post('/rides', payload);

      setSuccess(
        `🚗 Ride Published! ${data.ride.fromDistrict} → ${data.ride.toDistrict} (${company} ${model}) at ₹${data.ride.pricePerSeat}/seat.`
      );

      // Reset route fields
      setFromDistrict('');
      setToDistrict('');
      setDate('');
      setTime('');
      setCustomPrice('');

      // Refresh saved vehicles list
      api
        .get('/vehicles/my')
        .then(({ data: vList }) => setSavedVehicles(vList || []))
        .catch(() => {});

      if (onRideCreated) {
        onRideCreated(data.ride);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish ride.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="offer-form-container" style={{ textAlign: 'center' }}>
        <h3>Login Required to Offer a Seat</h3>
        <p style={{ margin: '12px 0 20px', color: '#555' }}>
          Register or log in as a <strong>Driver</strong> to publish rides, manage vehicles, and accept bookings.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/login" className="btn-primary" style={{ margin: 0 }}>
            Login as Driver
          </Link>
          <Link to="/signup" className="btn-secondary" style={{ margin: 0 }}>
            Create Driver Account
          </Link>
        </div>
      </div>
    );
  }

  if (user.role !== 'driver') {
    return (
      <div className="offer-form-container" style={{ textAlign: 'center' }}>
        <h3>Driver Account Required</h3>
        <p style={{ margin: '12px 0 18px', color: '#555' }}>
          You are logged in as a <strong>{user.role}</strong>. Only registered <strong>Drivers</strong> can post rides and offer seats.
        </p>
        <Link to="/dashboard" className="btn-primary" style={{ margin: 0 }}>
          Go to My Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="offer-form-container">
      {error && <div className="ss-alert error">{error}</div>}
      {success && <div className="ss-alert success">{success}</div>}

      <form id="offerSeatForm" onSubmit={handleSubmit}>
        <div className="offer-form-grid">
          <div className="form-group">
            <label>Driver Full Name</label>
            <input type="text" value={user.name} disabled style={{ backgroundColor: '#eef3fb' }} />
          </div>

          <div className="form-group">
            <label>Contact Number</label>
            <input type="tel" value={user.phone} disabled style={{ backgroundColor: '#eef3fb' }} />
          </div>

          {savedVehicles.length > 0 && (
            <div className="form-group full-width">
              <label htmlFor="savedVehicleSelect">Use Saved Vehicle (Optional)</label>
              <select
                id="savedVehicleSelect"
                value={selectedVehicleId}
                onChange={handleSavedVehicleSelect}
              >
                <option value="">-- Enter / Select a Vehicle Below --</option>
                {savedVehicles.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.company} {v.model} ({v.vehicleNumber}) — {v.category}, {v.seatingCapacity} Seater
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 1. Car Company */}
          <div className="form-group">
            <label htmlFor="offerCompanySearch">Car Company (Manufacturer)</label>
            <input
              type="text"
              id="offerCompanySearch"
              placeholder="Type to search company (e.g. Tata, Hyundai)..."
              value={companySearch}
              onChange={(e) => {
                const val = e.target.value;
                setCompanySearch(val);
                const exact = companies.find((c) => c.toLowerCase() === val.trim().toLowerCase());
                if (exact) {
                  setCompany(exact);
                } else {
                  const firstMatch = companies.find((c) =>
                    c.toLowerCase().includes(val.trim().toLowerCase())
                  );
                  if (firstMatch && val.trim() !== '') {
                    setCompany(firstMatch);
                    setModel('');
                  }
                }
              }}
              autoComplete="off"
            />
            <select
              id="offerCompany"
              value={company}
              onChange={(e) => handleCompanyChange(e.target.value)}
              required
            >
              <option value="">-- Select Car Company --</option>
              {filteredCompanies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <span className="search-hint">💡 Type in the box above to filter manufacturers</span>
          </div>

          {/* 2. Car Model */}
          <div className="form-group">
            <label htmlFor="offerModelSearch">Car Model</label>
            <input
              type="text"
              id="offerModelSearch"
              placeholder="Type to search car model..."
              value={modelSearch}
              onChange={(e) => setModelSearch(e.target.value)}
              disabled={!company}
              autoComplete="off"
            />
            <select
              id="offerModel"
              value={model}
              onChange={(e) => handleModelChange(e.target.value)}
              disabled={!company}
              required
            >
              <option value="">
                {company ? '-- Select Car Model --' : '-- First select car company above --'}
              </option>
              {availableModels.map((m) => (
                <option key={m.model} value={m.model}>
                  {m.model} ({m.category})
                </option>
              ))}
            </select>
            {company && availableModels.length === 0 && (
              <div style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px', fontWeight: 'bold' }}>
                No car model found
              </div>
            )}
            <span className="search-hint">💡 Models update automatically based on selected company</span>
          </div>

          {/* Vehicle Number Plate */}
          <div className="form-group">
            <label htmlFor="offerVehicleNo">Vehicle Number (Registration)</label>
            <input
              type="text"
              id="offerVehicleNo"
              placeholder="e.g. UP 75 AB 1234"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
              required
            />
          </div>

          {/* Vehicle Category */}
          <div className="form-group">
            <label htmlFor="offerCategory">Vehicle Category (Auto-detected)</label>
            <select
              id="offerCategory"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              {VEHICLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <span className="search-hint">💡 Automatically detected. You may manually correct if needed.</span>
          </div>

          {/* Total Seating Capacity */}
          <div className="form-group">
            <label htmlFor="offerTotalSeats">Total Seating Capacity</label>
            <select
              id="offerTotalSeats"
              value={totalSeats}
              onChange={(e) => setTotalSeats(e.target.value)}
              required
            >
              <option value="4">4 Seater</option>
              <option value="5">5 Seater</option>
              <option value="6">6 Seater</option>
              <option value="7">7 Seater</option>
              <option value="8">8 Seater</option>
              <option value="10">10 Seater</option>
            </select>
          </div>

          {/* Available Seats to Offer */}
          <div className="form-group">
            <label htmlFor="offerSeats">Available Passenger Seats to Offer</label>
            <input
              type="number"
              id="offerSeats"
              min="1"
              max={Number(totalSeats) || 9}
              value={availableSeats}
              onChange={(e) => setAvailableSeats(e.target.value)}
              required
            />
          </div>

          {/* Route */}
          <div className="form-group">
            <label htmlFor="offerFrom">Starting District / City (From)</label>
            <input
              type="text"
              id="offerFrom"
              placeholder="e.g. Agra"
              value={fromDistrict}
              onChange={(e) => setFromDistrict(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="offerTo">Destination District / City (To)</label>
            <input
              type="text"
              id="offerTo"
              placeholder="e.g. Delhi"
              value={toDistrict}
              onChange={(e) => setToDistrict(e.target.value)}
              required
            />
          </div>

          {/* Date & Time */}
          <div className="form-group">
            <label htmlFor="offerDate">Travel Date</label>
            <input
              type="date"
              id="offerDate"
              min={new Date().toISOString().split('T')[0]}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="offerTime">Departure Time</label>
            <input
              type="time"
              id="offerTime"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />
          </div>

          {/* Distance */}
          <div className="form-group">
            <label htmlFor="offerDistance">Travel Distance (in km)</label>
            <input
              type="number"
              id="offerDistance"
              min="10"
              max="2500"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              required
            />
            <span className="search-hint">💡 Used for automatic per-passenger fare calculation</span>
          </div>

          {/* Calculated Fare */}
          <div className="form-group">
            <label htmlFor="offerCustomPrice">Price Per Seat (₹) — Suggested: ₹{estimatedFare}</label>
            <div className="fare-display-box">
              <span>Estimated Fair Fare:</span>
              <span className="amount">₹{estimatedFare}</span>
            </div>
            <input
              type="number"
              id="offerCustomPrice"
              min="50"
              placeholder={`Leave blank to use ₹${estimatedFare}`}
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
              style={{ marginTop: '8px' }}
            />
          </div>
        </div>

        <button type="submit" id="offerSubmitBtn" disabled={submitting}>
          {submitting ? 'Publishing Ride...' : '🚗 Publish Trip & Offer Seats'}
        </button>
      </form>
    </div>
  );
}
