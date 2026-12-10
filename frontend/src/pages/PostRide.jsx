import React from 'react';
import { Link } from 'react-router-dom';
import OfferRideForm from '../components/OfferRideForm';
import '../styles/trips.css';

export default function PostRide() {
  return (
    <div className="post-ride-page">
      <section className="page-title">
        <h1>Post a Ride / Offer a Seat</h1>
        <p>
          Share empty seats in your car, calculate a fair cost-sharing fare automatically,
          and earn towards your fuel expenses.
        </p>
        <div style={{ marginTop: '12px' }}>
          <Link to="/dashboard" className="btn-secondary" style={{ margin: 0 }}>
            Manage My Posted Rides in Dashboard &rarr;
          </Link>
        </div>
      </section>

      <section className="offer-section" style={{ backgroundColor: '#f5f8ff', paddingTop: '30px' }}>
        <OfferRideForm />
      </section>
    </div>
  );
}
