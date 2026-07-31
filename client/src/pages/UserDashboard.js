import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import LoadingSpinner from '../components/LoadingSpinner';
import './Dashboard.css';
import './UserDashboard.css';

const UserDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Tabs
  const [activeTab, setActiveTab] = useState('requests'); // 'requests', 'tracking'
  
  // Tracking states
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [userRoute, setUserRoute] = useState(null);
  const [centers, setCenters] = useState([]);
  const [userLocation, setUserLocation] = useState({ lat: 12.9716, lng: 77.5946 });
  const [locating, setLocating] = useState(false);

  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersGroup = useRef(null);

  // Load Leaflet CDN Assets dynamically
  useEffect(() => {
    const cssId = 'leaflet-css';
    if (!document.getElementById(cssId)) {
      const link = document.createElement('link');
      link.id = cssId;
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const scriptId = 'leaflet-js';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => setLeafletLoaded(true);
      document.body.appendChild(script);
    } else {
      setLeafletLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
    fetchUserRoute();
    fetchCenters();
    getUserCoords();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await axios.get('/api/requests/my-requests');
      setRequests(res.data.requests);
    } catch (error) {
      setError('Failed to fetch requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserRoute = async () => {
    try {
      const res = await axios.get('/api/routes/my-route');
      setUserRoute(res.data.route);
    } catch (err) {
      console.error('Error fetching user tracking route:', err);
    }
  };

  const fetchCenters = async () => {
    try {
      const res = await axios.get('/api/centers');
      setCenters(res.data.centers);
    } catch (err) {
      console.error('Error fetching centers:', err);
    }
  };

  const getUserCoords = () => {
    if (navigator.geolocation) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setLocating(false);
        },
        () => {
          setLocating(false);
        }
      );
    }
  };

  // Render tracking map
  useEffect(() => {
    if (activeTab !== 'tracking' || !leafletLoaded || !mapRef.current) return;

    const L = window.L;

    if (!mapInstance.current) {
      mapInstance.current = L.map(mapRef.current).setView([userLocation.lat, userLocation.lng], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapInstance.current);

      markersGroup.current = L.featureGroup().addTo(mapInstance.current);
    }

    markersGroup.current.clearLayers();

    // 1. Add User marker
    const userIcon = L.divIcon({
      html: `<div class="user-map-pin"></div>`,
      className: 'custom-user-pin',
      iconSize: [20, 20]
    });

    L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
      .bindPopup('<strong>Your Location</strong>')
      .addTo(markersGroup.current);

    // 2. Add Collection Centers markers
    const centerIcon = L.divIcon({
      html: `<div class="center-map-pin"></div>`,
      className: 'custom-center-pin',
      iconSize: [26, 26]
    });

    centers.forEach(c => {
      L.marker([c.latitude, c.longitude], { icon: centerIcon })
        .bindPopup(`<strong>Center: ${c.name}</strong><br/>${c.address}`)
        .addTo(markersGroup.current);
    });

    // 3. Add Driver Route details if user has active route optimization schedule
    if (userRoute) {
      const waypoints = userRoute.optimizedRoute;
      const latlngs = [];

      const depotIcon = L.divIcon({
        html: `<div class="depot-map-pin"></div>`,
        className: 'custom-depot-pin',
        iconSize: [24, 24]
      });

      const routePickupIcon = (seq) => L.divIcon({
        html: `<div class="pickup-map-pin">${seq}</div>`,
        className: 'custom-pickup-pin',
        iconSize: [20, 20]
      });

      waypoints.forEach(node => {
        const latlng = [node.latitude, node.longitude];
        latlngs.push(latlng);

        const isDepot = node.requestId === null;

        L.marker(latlng, { icon: isDepot ? depotIcon : routePickupIcon(node.sequence) })
          .bindPopup(`<strong>${node.deviceName}</strong><br/>${node.address}`)
          .addTo(markersGroup.current);
      });

      if (userRoute.routeGeometry) {
        L.geoJSON(userRoute.routeGeometry, {
          style: { color: '#764ba2', weight: 5, opacity: 0.8 }
        }).addTo(markersGroup.current);
      } else {
        L.polyline(latlngs, { color: '#667eea', weight: 4, dashArray: '8, 8' }).addTo(markersGroup.current);
      }
    }

    if (centers.length > 0 || userRoute) {
      mapInstance.current.fitBounds(markersGroup.current.getBounds(), { padding: [50, 50] });
    } else {
      mapInstance.current.setView([userLocation.lat, userLocation.lng], 13);
    }

  }, [activeTab, leafletLoaded, userLocation, centers, userRoute]);

  const getStatusClass = (status) => {
    return `status-badge status-${status.toLowerCase()}`;
  };

  if (loading) {
    return <LoadingSpinner message="Loading your requests..." />;
  }

  return (
    <div className="container">
      <div className="user-dashboard-header">
        <div className="title-row">
          <h1>My E-Waste Dashboard</h1>
          <Link to="/create-request" className="btn btn-primary">
            + New Request
          </Link>
        </div>

        <div className="user-tab-navigation">
          <button 
            className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
            onClick={() => setActiveTab('requests')}
          >
            📋 My Requests
          </button>
          <button 
            className={`tab-btn ${activeTab === 'tracking' ? 'active' : ''}`}
            onClick={() => setActiveTab('tracking')}
          >
            📍 Pickup Tracking & Maps
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Requests List Tab */}
      {activeTab === 'requests' && (
        <>
          {requests.length === 0 ? (
            <div className="card text-center">
              <p>No requests yet. Create your first e-waste pickup request!</p>
              <Link to="/create-request" className="btn btn-primary" style={{ marginTop: '15px' }}>
                Create Request
              </Link>
            </div>
          ) : (
            <div className="requests-grid animate-fadeIn">
              {requests.map((request) => (
                <div key={request._id} className="request-card">
                  <div className="request-header">
                    <h3>{request.deviceName}</h3>
                    <span className={getStatusClass(request.status)}>
                      {request.status}
                    </span>
                  </div>
                  
                  <div className="request-details">
                    <p><strong>Category:</strong> {request.deviceCategory}</p>
                    {request.brand && <p><strong>Brand:</strong> {request.brand} ({request.age} yrs old)</p>}
                    <p><strong>Condition:</strong> {request.condition}</p>
                    <p><strong>Description:</strong> {request.description}</p>

                    {/* AI Prediction Details */}
                    {request.predictedCategory && (
                      <div className="ai-user-badge">
                        🤖 AI Classify: <strong>{request.predictedCategory}</strong> ({Math.round(request.predictionConfidence * 100)}% conf)
                      </div>
                    )}

                    {/* Value predict display */}
                    {request.estimatedValue > 0 && (
                      <p className="user-resale-tag"><strong>Estimated Value:</strong> ₹{request.estimatedValue}</p>
                    )}

                    {request.pickupDate && (
                      <p><strong>Pickup Date:</strong> {new Date(request.pickupDate).toLocaleDateString()}</p>
                    )}
                    {request.assignedPersonnel && (
                      <p><strong>Assigned Driver:</strong> {request.assignedPersonnel}</p>
                    )}
                    <p><strong>Submitted:</strong> {new Date(request.createdAt).toLocaleDateString()}</p>
                  </div>

                  {request.images && request.images.length > 0 && (
                    <div className="request-images">
                      {request.images.map((img, idx) => (
                        <img
                          key={idx}
                          src={img.startsWith('http') ? img : `${window.location.protocol}//${window.location.hostname}:5000${img}`}
                          alt={`Device ${idx + 1}`}
                          className="request-image"
                        />
                      ))}
                    </div>
                  )}

                  {request.adminNotes && (
                    <div className="admin-notes">
                      <strong>Admin Notes:</strong> {request.adminNotes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Pickup Tracking Tab */}
      {activeTab === 'tracking' && (
        <div className="tracking-tab-layout animate-fadeIn">
          <div className="sidebar-card">
            <h3>Pickup Route Tracking</h3>
            <p className="helper-text">Track your active scheduled drivers, their optimized route sequences, and see nearby collection centers.</p>

            {userRoute ? (
              <div className="active-tracking-details">
                <div className="tracking-status-card">
                  <div className="driver-avatar">🚚</div>
                  <div>
                    <h4>{userRoute.assignedPersonnel}</h4>
                    <p className="subtext">Assigned Driver</p>
                  </div>
                </div>

                <div className="route-stats-grid">
                  <div className="r-stat">
                    <span>Est. Distance</span>
                    <strong>{userRoute.totalDistance} km</strong>
                  </div>
                  <div className="r-stat">
                    <span>Expected Duration</span>
                    <strong>{userRoute.estimatedTime}</strong>
                  </div>
                </div>

                <div className="route-sequence-list">
                  <h4>Route Schedule Stops</h4>
                  {userRoute.optimizedRoute.map((stop, index) => {
                    const isUserStop = stop.address === requests.find(r => r._id === stop.requestId)?.user?.address;
                    return (
                      <div key={index} className={`sequence-stop-item ${isUserStop ? 'user-stop' : ''}`}>
                        <span className="stop-number">{stop.sequence === 0 ? 'Start' : stop.sequence}</span>
                        <div>
                          <strong>{stop.deviceName}</strong>
                          <p>{stop.address}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="no-route-alert">
                <p>No active scheduled pickup routes found for your account.</p>
                <span className="subtext">Submit a request, and once approved, admins will optimize and schedule a route that will display here.</span>
              </div>
            )}
            
            <button className="btn btn-secondary" onClick={getUserCoords} disabled={locating} style={{ marginTop: '15px', width: '100%' }}>
              {locating ? 'Locating...' : '🎯 Recenter My Location'}
            </button>
          </div>

          <div className="map-view-card">
            <div ref={mapRef} className="user-tracking-map"></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
