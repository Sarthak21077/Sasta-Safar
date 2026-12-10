import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/howitworks.css';

const FAQ_ITEMS = [
  {
    q: 'Is Sasta Safar safe for travellers?',
    a: 'Yes! We register drivers and travellers with verified email addresses and 10-digit mobile numbers, provide a dedicated Safety & Security Hub, and maintain community ratings after completed trips.'
  },
  {
    q: 'How do I pay for my trip?',
    a: 'The system supports Razorpay online payment integration when gateway credentials are configured. Until live merchant keys are enabled, bookings clearly show Payment: Pending Integration and fares are settled transparently.'
  },
  {
    q: 'How do drivers decide the seat price?',
    a: 'The platform automatically calculates a fair per-seat fare based on distance and vehicle category so travel costs are shared fairly rather than operated for commercial profit.'
  },
  {
    q: 'Can I cancel a booked trip?',
    a: 'Yes, you can cancel your pending or confirmed booking from your Dashboard before departure. Cancelled seats are immediately restored to the ride for other travellers.'
  },
  {
    q: 'What if the driver cancels the ride?',
    a: 'If a driver cancels a ride, affected travellers receive a notification in their Dashboard immediately and can search and book another available ride on the same route.'
  },
  {
    q: 'Can I offer a seat if I am travelling by car?',
    a: 'Absolutely! Any registered driver with empty seats can post a trip by providing the vehicle details, route, date, time, and seats to share fuel costs.'
  }
];

export default function HowItWorks() {
  const { user } = useAuth();
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <div className="howitworks-page">
      <section className="page-title">
        <h1>How Sasta Safar Works</h1>
        <p>Simple steps to travel or share your seat.</p>
      </section>

      {/* For Travellers */}
      <section className="steps-section">
        <h2>For Travellers</h2>
        <div className="steps">
          <div className="step">
            <span>1</span>
            <h3>Sign Up</h3>
            <p>Create your free account in a minute.</p>
          </div>
          <div className="step">
            <span>2</span>
            <h3>Search a Trip</h3>
            <p>Enter From, To and Date to find rides.</p>
          </div>
          <div className="step">
            <span>3</span>
            <h3>Book a Seat</h3>
            <p>Pick the trip you like and book your seat.</p>
          </div>
          <div className="step">
            <span>4</span>
            <h3>Travel Together</h3>
            <p>Meet the driver and enjoy your journey.</p>
          </div>
        </div>
      </section>

      {/* For Drivers */}
      <section className="steps-section drivers">
        <h2>For Drivers</h2>
        <div className="steps">
          <div className="step">
            <span>1</span>
            <h3>Sign Up</h3>
            <p>Create your account and add your details.</p>
          </div>
          <div className="step">
            <span>2</span>
            <h3>Post a Trip</h3>
            <p>Add route, date, time, price and seats.</p>
          </div>
          <div className="step">
            <span>3</span>
            <h3>Accept Requests</h3>
            <p>Check booking requests from travellers.</p>
          </div>
          <div className="step">
            <span>4</span>
            <h3>Save Money</h3>
            <p>Share your seats and cover your fuel cost.</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="faq">
        <h2>Frequently Asked Questions</h2>
        <div className="faq-container">
          {FAQ_ITEMS.map((item, idx) => {
            const isHighlighted = openIndex === idx;
            return (
              <div
                key={item.q}
                className="faq-item"
                style={
                  isHighlighted
                    ? { boxShadow: '0 8px 25px rgba(23, 105, 255, 0.25)' }
                    : undefined
                }
                onClick={() => setOpenIndex(isHighlighted ? null : idx)}
              >
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="cta">
        <h2>Ready to start your journey?</h2>
        <div className="buttons">
          <Link to="/trips" className="btn-primary">
            Find a Trip
          </Link>
          <Link
            to={user?.role === 'driver' ? '/post-ride' : '/trips#offer-section'}
            className="btn-secondary"
          >
            Offer a Seat
          </Link>
        </div>
      </section>
    </div>
  );
}
