import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/home.css';

export default function About() {
  const { user } = useAuth();

  return (
    <div className="about-page">
      {/* About Hero Section */}
      <section className="about-hero">
        <p className="tagline">LEARN MORE ABOUT US</p>
        <h1>About Sasta Safar</h1>
        <p>
          Sasta Safar is a community-driven ride-sharing and carpooling web platform
          built to make inter-district travel affordable, safe, and eco-friendly.
        </p>
      </section>

      {/* Mission and Vision */}
      <section className="about-section">
        <h2>Our Mission &amp; Vision</h2>

        <div className="about-grid">
          <div className="about-card">
            <h3>🎯 Our Mission</h3>
            <p>
              To help everyday travellers save money on transport while enabling
              drivers to share their fuel expenses by offering empty seats in their vehicles.
            </p>
          </div>

          <div className="about-card">
            <h3>🌱 Eco-Friendly Travel</h3>
            <p>
              By carpooling and sharing rides, we reduce the number of vehicles on the road,
              cutting traffic congestion and decreasing vehicle carbon emissions.
            </p>
          </div>

          <div className="about-card">
            <h3>🤝 Community Driven</h3>
            <p>
              Connecting students, working professionals, and frequent commuters across
              districts to make travel friendly, social, and cost-effective.
            </p>
          </div>
        </div>
      </section>

      {/* Project Overview */}
      <section className="about-section alt">
        <h2>Project Architecture &amp; Overview</h2>

        <div className="about-grid">
          <div className="about-card">
            <h3>💻 Tech Stack</h3>
            <p>
              Built with the MERN Stack — React.js &amp; React Router on the frontend,
              Node.js &amp; Express.js REST APIs on the backend, and MongoDB with Mongoose.
            </p>
          </div>

          <div className="about-card">
            <h3>⚡ Key Features</h3>
            <p>
              Interactive ride search &amp; filtering, atomic seat booking, ride posting with
              automatic fare calculation, JWT authentication, and persistent MongoDB storage.
            </p>
          </div>

          <div className="about-card">
            <h3>🎓 Academic Purpose</h3>
            <p>
              Developed as an MCA college project at KIET Deemed to be University
              demonstrating full-stack web engineering, security, and responsive UI design.
            </p>
          </div>
        </div>
      </section>

      {/* Call To Action */}
      <section className="about-section" style={{ textAlign: 'center' }}>
        <h2>Ready to Explore Trips?</h2>

        <div className="buttons" style={{ marginTop: '20px' }}>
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
