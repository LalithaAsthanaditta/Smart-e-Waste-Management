import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import LoadingSpinner from '../components/LoadingSpinner';
import './NearbyCenters.css';

const NearbyCenters = () => {
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchRadius, setSearchRadius] = useState(10); // km
  const [userLocation, setUserLocation] = useState({ lat: 12.9716, lng: 77.5946 }); // Default Bangalore
  const [locatingUser, setLocatingUser] = useState(false);
  const [geofenceAlert, setGeofenceAlert] = useState(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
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

  // Get User Location on load
  useEffect(() => {
    getUserCoords();
  }, []);

  const getUserCoords = () => {
    if (navigator.geolocation) {
      setLocatingUser(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(coords);
          setLocatingUser(false);
          // Save location in profile database too (best effort)
          axios.patch('/api/auth/profile/location', coords).catch(() => {});
        },
        (error) => {
          console.warn('Geolocation access denied/failed, using default coordinates:', error.message);
          setLocatingUser(false);
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  };

  // Fetch Nearby Centers when location or radius changes
  useEffect(() => {
    fetchCenters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLocation, searchRadius]);

  const fetchCenters = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/centers/nearby?latitude=${userLocation.lat}&longitude=${userLocation.lng}&radius=${searchRadius}`);
      setCenters(res.data.centers);
      checkGeofences(res.data.centers);
    } catch (err) {
      console.error('Error fetching nearby centers:', err);
    } finally {
      setLoading(false);
    }
  };

  // Check geofences (if user is within 1km of any center)
  const checkGeofences = (centerList) => {
    if (!centerList || centerList.length === 0) return;
    
    // Find closest center
    let closest = null;
    let minDistance = Infinity;

    centerList.forEach(center => {
      // Simple Haversine calculation client-side
      const dist = calculateDistance(userLocation.lat, userLocation.lng, center.latitude, center.longitude);
      if (dist < minDistance) {
        minDistance = dist;
        closest = { center, distance: dist };
      }
    });

    // If closest center is within 1 km (1000m)
    if (closest && closest.distance <= 1.0) {
      setGeofenceAlert({
        centerName: closest.center.name,
        address: closest.center.address,
        distanceMeters: Math.round(closest.distance * 1000)
      });
    } else {
      setGeofenceAlert(null);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Render/Update Map
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current) return;

    const L = window.L;

    // Initialize map if not done already
    if (!mapInstance.current) {
      mapInstance.current = L.map(mapRef.current).setView([userLocation.lat, userLocation.lng], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapInstance.current);

      markersGroup.current = L.featureGroup().addTo(mapInstance.current);
    } else {
      // Reset view to user location
      mapInstance.current.setView([userLocation.lat, userLocation.lng], 13);
    }

    // Clear existing markers
    markersGroup.current.clearLayers();

    // Create user marker
    const userIcon = L.divIcon({
      html: `<div class="user-map-pin"></div>`,
      className: 'custom-user-pin',
      iconSize: [20, 20]
    });

    L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
      .bindPopup('<strong>Your Location</strong>')
      .addTo(markersGroup.current);

    // Create center markers
    centers.forEach(center => {
      const dist = calculateDistance(userLocation.lat, userLocation.lng, center.latitude, center.longitude);
      
      const centerIcon = L.divIcon({
        html: `<div class="center-map-pin"></div>`,
        className: 'custom-center-pin',
        iconSize: [30, 30]
      });

      L.marker([center.latitude, center.longitude], { icon: centerIcon })
        .bindPopup(`
          <div class="map-popup">
            <h4>${center.name}</h4>
            <p>${center.address}</p>
            <p><strong>Contact:</strong> ${center.contact}</p>
            <p><strong>Distance:</strong> ${dist.toFixed(2)} km away</p>
          </div>
        `)
        .addTo(markersGroup.current);
    });

    // Fit map bounds to show all markers if there are centers
    if (centers.length > 0) {
      mapInstance.current.fitBounds(markersGroup.current.getBounds(), { padding: [50, 50] });
    }

  }, [leafletLoaded, centers, userLocation]);

  return (
    <div className="container">
      <div className="dashboard-header">
        <h1>Nearby Collection Centers</h1>
        <button className="btn btn-secondary" onClick={getUserCoords} disabled={locatingUser}>
          {locatingUser ? 'Finding location...' : '🔄 Recenter My Location'}
        </button>
      </div>

      {geofenceAlert && (
        <div className="geofence-alert animate-shake">
          <div className="alert-content">
            <span className="alert-icon">📍</span>
            <div>
              <h3>Geofence Alert!</h3>
              <p>You are only <strong>{geofenceAlert.distanceMeters}m</strong> away from <strong>{geofenceAlert.centerName}</strong>.</p>
              <p className="subtext">Drop off your e-waste directly at: {geofenceAlert.address}</p>
            </div>
            <button className="close-alert-btn" onClick={() => setGeofenceAlert(null)}>✕</button>
          </div>
        </div>
      )}

      <div className="centers-layout">
        <div className="sidebar-card">
          <div className="form-group">
            <label>Search Radius: <strong>{searchRadius} km</strong></label>
            <input
              type="range"
              min="2"
              max="50"
              value={searchRadius}
              onChange={(e) => setSearchRadius(parseInt(e.target.value))}
              className="radius-slider"
            />
          </div>

          <h3>Collection Centers ({centers.length})</h3>
          
          {loading ? (
            <div className="sidebar-loading">
              <span className="spinner-small"></span> Finding centers...
            </div>
          ) : centers.length === 0 ? (
            <p className="no-centers">No collection centers found within {searchRadius}km. Try increasing the radius.</p>
          ) : (
            <div className="centers-list">
              {centers.map(center => {
                const dist = calculateDistance(userLocation.lat, userLocation.lng, center.latitude, center.longitude);
                return (
                  <div 
                    key={center._id} 
                    className="center-list-item"
                    onClick={() => {
                      if (mapInstance.current) {
                        mapInstance.current.setView([center.latitude, center.longitude], 15);
                      }
                    }}
                  >
                    <h4>{center.name}</h4>
                    <p className="center-address">📍 {center.address}</p>
                    <p className="center-contact">📞 {center.contact}</p>
                    <div className="center-footer">
                      <span className="distance-badge">{dist.toFixed(1)} km away</span>
                      <a 
                        href={`https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${center.latitude},${center.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="directions-link"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Get Directions ↗
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="map-card">
          {!leafletLoaded && <LoadingSpinner message="Loading interactive map..." />}
          <div ref={mapRef} className="leaflet-map-container"></div>
        </div>
      </div>
    </div>
  );
};

export default NearbyCenters;
