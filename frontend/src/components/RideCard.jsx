import React from 'react';
import { Link } from 'react-router-dom';

export function formatTripDate(dateValue) {
  if (!dateValue) return 'Upcoming';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export default function RideCard({ ride, onBookClick, currentUserId }) {
  const driverName = ride.driver?.name || 'Driver';
  const driverRating =
    ride.driver?.ratingCount > 0
      ? `⭐ ${ride.driver.avgRating.toFixed(1)} (${ride.driver.ratingCount})`
      : '⭐ New Driver';
  const company = ride.vehicle?.company || 'Car';
  const model = ride.vehicle?.model || 'Model';
  const category = ride.vehicle?.category || 'Hatchback';
  const vehicleNumber = ride.vehicle?.vehicleNumber || 'Registered';
  const isFull = ride.availableSeats <= 0;
  const isOwnRide = currentUserId && ride.driver?._id === currentUserId;

  return (
    <div className="trip-card">
      <div>
        <div className="route">
          <span className="city-from">{ride.fromDistrict}</span>
          <span className="arrow">&rarr;</span>
          <span className="city-to">{ride.toDistrict}</span>
        </div>

        <div className="car-info-badge">
          🚗 {company} {model} &bull; {category}
        </div>

        <p className="info">
          📅 Date: {formatTripDate(ride.date)} &nbsp;|&nbsp; ⏰ {ride.time}
        </p>
        <p className="info">
          🔢 Vehicle No: <span className="vehicle-no-badge">{vehicleNumber}</span>
        </p>
        <p className="info">
          🛣️ Distance: <strong>{ride.distanceKm} km</strong>
        </p>
        <p className="info">
          👤 Driver: <strong>{driverName}</strong> &nbsp;({driverRating})
        </p>
        <p className="info seats-info">
          💺 Available Seats: <span className="seat-count">{ride.availableSeats}</span> / {ride.totalSeats}
        </p>
      </div>

      <div className="card-bottom">
        <p className="price">
          ₹{ride.pricePerSeat} <small>/ seat</small>
        </p>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Link
            to={`/bookings/${ride._id}`}
            style={{
              fontSize: '13px',
              color: '#1769ff',
              textDecoration: 'none',
              fontWeight: 'bold'
            }}
          >
            Details
          </Link>
          <button
            type="button"
            className={`btn-book ${isFull ? 'btn-booked' : ''}`}
            disabled={isFull || isOwnRide}
            title={isOwnRide ? 'You cannot book your own ride' : ''}
            onClick={() => onBookClick(ride)}
          >
            {isOwnRide ? 'Your Ride' : isFull ? 'Full' : 'Book Seat'}
          </button>
        </div>
      </div>
    </div>
  );
}
