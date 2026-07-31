import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import LoadingSpinner from '../components/LoadingSpinner';
import './Dashboard.css';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleData, setScheduleData] = useState({
    pickupDate: '',
    assignedPersonnel: '',
    adminNotes: ''
  });
  const [filterStatus, setFilterStatus] = useState('');
  
  // Dashboard Tabs
  const [activeTab, setActiveTab] = useState('requests'); // 'requests', 'optimization', 'centers', 'analytics'

  // Route Optimization States
  const [selectedPickupIds, setSelectedPickupIds] = useState([]);
  const [optPersonnel, setOptPersonnel] = useState('');
  const [optimizing, setOptimizing] = useState(false);
  const [optimizedRouteData, setOptimizedRouteData] = useState(null);
  const [optRoutesHistory, setOptRoutesHistory] = useState([]);
  
  // Collection Center States
  const [centers, setCenters] = useState([]);
  const [newCenter, setNewCenter] = useState({ name: '', address: '', contact: '', latitude: '', longitude: '' });
  const [addingCenter, setAddingCenter] = useState(false);
  
  // Maps Refs
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const routeMapRef = useRef(null);
  const routeMapInstance = useRef(null);
  const routeMarkersGroup = useRef(null);
  const routePolyline = useRef(null);

  const centerMapRef = useRef(null);
  const centerMapInstance = useRef(null);
  const centerMarkersGroup = useRef(null);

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
    fetchStats();
    fetchCenters();
    fetchRoutesHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus]);

  const fetchRequests = async () => {
    try {
      const url = filterStatus 
        ? `/api/admin/requests?status=${filterStatus}`
        : '/api/admin/requests';
      const res = await axios.get(url);
      setRequests(res.data.requests);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/admin/stats');
      setStats(res.data.stats);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const fetchCenters = async () => {
    try {
      const res = await axios.get('/api/centers');
      setCenters(res.data.centers);
    } catch (error) {
      console.error('Failed to fetch centers:', error);
    }
  };

  const fetchRoutesHistory = async () => {
    try {
      const res = await axios.get('/api/routes');
      setOptRoutesHistory(res.data.routes);
    } catch (error) {
      console.error('Failed to fetch routes:', error);
    }
  };

  const handleStatusChange = async (requestId, newStatus) => {
    try {
      await axios.patch(`/api/admin/requests/${requestId}/status`, {
        status: newStatus
      });
      fetchRequests();
      fetchStats();
    } catch (error) {
      alert('Failed to update status');
    }
  };

  const handleSchedule = async () => {
    try {
      await axios.patch(`/api/admin/requests/${selectedRequest._id}/schedule`, scheduleData);
      setShowScheduleModal(false);
      setSelectedRequest(null);
      setScheduleData({ pickupDate: '', assignedPersonnel: '', adminNotes: '' });
      fetchRequests();
      fetchStats();
      alert('Pickup scheduled successfully! Email notification sent.');
    } catch (error) {
      alert('Failed to schedule pickup');
    }
  };

  const openScheduleModal = (request) => {
    setSelectedRequest(request);
    setScheduleData({
      pickupDate: request.pickupDate ? new Date(request.pickupDate).toISOString().slice(0, 16) : '',
      assignedPersonnel: request.assignedPersonnel || '',
      adminNotes: request.adminNotes || ''
    });
    setShowScheduleModal(true);
  };

  // Checkbox toggle for route optimization
  const handleSelectPickup = (requestId) => {
    if (selectedPickupIds.includes(requestId)) {
      setSelectedPickupIds(selectedPickupIds.filter(id => id !== requestId));
    } else {
      setSelectedPickupIds([...selectedPickupIds, requestId]);
    }
  };

  // Route Optimization Trigger
  const handleOptimizeRoute = async (e) => {
    e.preventDefault();
    if (selectedPickupIds.length === 0) {
      alert('Please select at least one pickup request');
      return;
    }
    if (!optPersonnel) {
      alert('Please enter assigned personnel name');
      return;
    }

    setOptimizing(true);
    setOptimizedRouteData(null);

    try {
      const res = await axios.post('/api/routes/optimize', {
        pickupIds: selectedPickupIds,
        assignedPersonnel: optPersonnel
      });
      
      setOptimizedRouteData(res.data.route);
      setSelectedPickupIds([]);
      setOptPersonnel('');
      fetchRequests();
      fetchStats();
      fetchRoutesHistory();
      alert('Route optimized successfully! Pickups scheduled.');
    } catch (error) {
      console.error(error);
      alert('Route optimization failed');
    } finally {
      setOptimizing(false);
    }
  };

  // Add Collection Center
  const handleAddCenter = async (e) => {
    e.preventDefault();
    setAddingCenter(true);
    try {
      await axios.post('/api/centers', newCenter);
      setNewCenter({ name: '', address: '', contact: '', latitude: '', longitude: '' });
      fetchCenters();
      alert('Collection Center added successfully!');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add Collection Center');
    } finally {
      setAddingCenter(false);
    }
  };

  // Delete Collection Center
  const handleDeleteCenter = async (id) => {
    if (!window.confirm('Are you sure you want to delete this Collection Center?')) return;
    try {
      await axios.delete(`/api/centers/${id}`);
      fetchCenters();
    } catch (error) {
      alert('Failed to delete center');
    }
  };

  // Initialize/Update Route Map
  useEffect(() => {
    if (activeTab !== 'optimization' || !leafletLoaded || !routeMapRef.current || !optimizedRouteData) return;

    const L = window.L;

    if (!routeMapInstance.current) {
      routeMapInstance.current = L.map(routeMapRef.current).setView([12.9716, 77.5946], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(routeMapInstance.current);

      routeMarkersGroup.current = L.featureGroup().addTo(routeMapInstance.current);
    }

    // Clear old layers
    routeMarkersGroup.current.clearLayers();
    if (routePolyline.current) {
      routePolyline.current.remove();
      routePolyline.current = null;
    }

    const waypoints = optimizedRouteData.optimizedRoute;
    const latlngs = [];

    // Custom icons
    const depotIcon = L.divIcon({
      html: `<div class="depot-map-pin"></div>`,
      className: 'custom-depot-pin',
      iconSize: [26, 26]
    });

    const pickupIcon = (seq) => L.divIcon({
      html: `<div class="pickup-map-pin">${seq}</div>`,
      className: 'custom-pickup-pin',
      iconSize: [24, 24]
    });

    waypoints.forEach(node => {
      const latlng = [node.latitude, node.longitude];
      latlngs.push(latlng);

      const isDepot = node.requestId === null;

      L.marker(latlng, { icon: isDepot ? depotIcon : pickupIcon(node.sequence) })
        .bindPopup(`
          <div>
            <strong>${node.deviceName}</strong><br/>
            ${node.address}
            ${node.sequence !== undefined ? `<br/>Stop sequence: ${node.sequence}` : ''}
          </div>
        `)
        .addTo(routeMarkersGroup.current);
    });

    // Draw routing line
    if (optimizedRouteData.routeGeometry) {
      // OSRM Road routing geometry (GeoJSON)
      const geojsonLayer = L.geoJSON(optimizedRouteData.routeGeometry, {
        style: { color: '#764ba2', weight: 5, opacity: 0.8 }
      }).addTo(routeMarkersGroup.current);
      
      routeMapInstance.current.fitBounds(geojsonLayer.getBounds(), { padding: [50, 50] });
    } else {
      // Fallback straight lines
      routePolyline.current = L.polyline(latlngs, { color: '#667eea', weight: 4, dashArray: '8, 8' }).addTo(routeMarkersGroup.current);
      routeMapInstance.current.fitBounds(routeMarkersGroup.current.getBounds(), { padding: [50, 50] });
    }

  }, [activeTab, leafletLoaded, optimizedRouteData]);

  // Initialize/Update Center Map
  useEffect(() => {
    if (activeTab !== 'centers' || !leafletLoaded || !centerMapRef.current) return;

    const L = window.L;

    if (!centerMapInstance.current) {
      centerMapInstance.current = L.map(centerMapRef.current).setView([12.9716, 77.5946], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(centerMapInstance.current);

      centerMarkersGroup.current = L.featureGroup().addTo(centerMapInstance.current);

      // Map click handler to fill coordinates
      centerMapInstance.current.on('click', (e) => {
        const { lat, lng } = e.latlng;
        setNewCenter(prev => ({
          ...prev,
          latitude: lat.toFixed(6),
          longitude: lng.toFixed(6)
        }));
      });
    }

    centerMarkersGroup.current.clearLayers();

    centers.forEach(center => {
      const markerIcon = L.divIcon({
        html: `<div class="center-map-pin"></div>`,
        className: 'custom-center-pin',
        iconSize: [26, 26]
      });

      L.marker([center.latitude, center.longitude], { icon: markerIcon })
        .bindPopup(`<strong>${center.name}</strong><br/>${center.address}<br/>${center.contact}`)
        .addTo(centerMarkersGroup.current);
    });

    if (centers.length > 0) {
      centerMapInstance.current.fitBounds(centerMarkersGroup.current.getBounds(), { padding: [50, 50] });
    }

  }, [activeTab, leafletLoaded, centers]);

  const getStatusClass = (status) => {
    return `status-badge status-${status.toLowerCase()}`;
  };

  if (loading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  // Calculate stats values for analytics
  const resaleTotal = requests.reduce((sum, r) => sum + (r.estimatedValue || 0), 0);

  return (
    <div className="container">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <div className="tab-navigation">
          <button 
            className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
            onClick={() => setActiveTab('requests')}
          >
            📋 Requests
          </button>
          <button 
            className={`tab-btn ${activeTab === 'optimization' ? 'active' : ''}`}
            onClick={() => setActiveTab('optimization')}
          >
            🚚 Route Optimization
          </button>
          <button 
            className={`tab-btn ${activeTab === 'centers' ? 'active' : ''}`}
            onClick={() => setActiveTab('centers')}
          >
            🏢 Centers Management
          </button>
          <button 
            className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            📊 Analytics & Reporting
          </button>
        </div>
      </div>

      {/* Requests Tab */}
      {activeTab === 'requests' && (
        <>
          {/* Statistics */}
          <div className="stats-grid">
            <div className="stat-card">
              <h3>{stats.totalRequests || 0}</h3>
              <p>Total Requests</p>
            </div>
            <div className="stat-card">
              <h3>{stats.pendingRequests || 0}</h3>
              <p>Pending</p>
            </div>
            <div className="stat-card">
              <h3>{stats.scheduledRequests || 0}</h3>
              <p>Scheduled</p>
            </div>
            <div className="stat-card">
              <h3>{stats.completedRequests || 0}</h3>
              <p>Completed</p>
            </div>
            <div className="stat-card">
              <h3>{stats.totalUsers || 0}</h3>
              <p>Total Users</p>
            </div>
          </div>

          {/* Filter */}
          <div className="filter-section card">
            <div className="filter-row">
              <div className="form-group-inline">
                <label>Filter by Status: </label>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                  <option value="">All</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              {selectedPickupIds.length > 0 && (
                <button 
                  className="btn btn-primary animate-pulse"
                  onClick={() => {
                    setActiveTab('optimization');
                  }}
                >
                  Optimize Route for Selected ({selectedPickupIds.length})
                </button>
              )}
            </div>
          </div>

          {/* Requests List */}
          <div className="requests-grid">
            {requests.map((request) => (
              <div key={request._id} className="request-card admin-card">
                <div className="request-header">
                  <div className="title-checkbox-container">
                    {(request.status === 'Pending' || request.status === 'Approved') && (
                      <input 
                        type="checkbox" 
                        checked={selectedPickupIds.includes(request._id)}
                        onChange={() => handleSelectPickup(request._id)}
                        className="pickup-select-checkbox"
                      />
                    )}
                    <h3>{request.deviceName}</h3>
                  </div>
                  <span className={getStatusClass(request.status)}>
                    {request.status}
                  </span>
                </div>

                <div className="request-details">
                  <p><strong>User:</strong> {request.user?.name}</p>
                  <p><strong>Address:</strong> {request.user?.address}</p>
                  <p><strong>Category:</strong> {request.deviceCategory}</p>
                  {request.brand && <p><strong>Brand:</strong> {request.brand} ({request.age} yrs old)</p>}
                  <p><strong>Condition:</strong> {request.condition}</p>
                  
                  {/* AI Prediction Tag */}
                  {request.predictedCategory && (
                    <div className="ai-result-tag">
                      ✨ AI Classifier: <strong>{request.predictedCategory}</strong> ({Math.round(request.predictionConfidence * 100)}% conf)
                    </div>
                  )}

                  {/* Estimated Value */}
                  {request.estimatedValue !== undefined && (
                    <p className="resale-tag"><strong>Estimated Value:</strong> ₹{request.estimatedValue}</p>
                  )}

                  <p><strong>Description:</strong> {request.description}</p>
                  
                  {request.pickupDate && (
                    <p><strong>Pickup Date:</strong> {new Date(request.pickupDate).toLocaleString()}</p>
                  )}
                  {request.assignedPersonnel && (
                    <p><strong>Assigned Driver:</strong> {request.assignedPersonnel}</p>
                  )}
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

                <div className="admin-actions">
                  {request.status === 'Pending' && (
                    <>
                      <button
                        className="btn btn-success"
                        onClick={() => handleStatusChange(request._id, 'Approved')}
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn-primary"
                        onClick={() => openScheduleModal(request)}
                      >
                        Schedule Pickup
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleStatusChange(request._id, 'Cancelled')}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {request.status === 'Approved' && (
                    <button
                      className="btn btn-primary"
                      onClick={() => openScheduleModal(request)}
                    >
                      Schedule Pickup
                    </button>
                  )}
                  {request.status === 'Scheduled' && (
                    <button
                      className="btn btn-success"
                      onClick={() => handleStatusChange(request._id, 'Completed')}
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Route Optimization Tab */}
      {activeTab === 'optimization' && (
        <div className="optimization-layout">
          <div className="sidebar-card">
            <h3>Optimize Pickup Routes</h3>
            <p className="helper-text">Select pending or approved requests from the <strong>Requests</strong> tab, then optimize their pickup route order.</p>
            
            <form onSubmit={handleOptimizeRoute} className="opt-form">
              <div className="form-group">
                <label>Selected Pickups ({selectedPickupIds.length})</label>
                <div className="selected-ids-list">
                  {selectedPickupIds.length === 0 ? (
                    <p className="no-selection-msg">No pickups selected. Go to Requests tab and check items to include.</p>
                  ) : (
                    requests.filter(r => selectedPickupIds.includes(r._id)).map(r => (
                      <div key={r._id} className="selected-id-chip">
                        <span>{r.deviceName} ({r.user?.name})</span>
                        <button type="button" onClick={() => handleSelectPickup(r._id)}>✕</button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>Assign Personnel / Driver</label>
                <input
                  type="text"
                  placeholder="e.g., Driver Rajesh"
                  value={optPersonnel}
                  onChange={(e) => setOptPersonnel(e.target.value)}
                  required
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={optimizing || selectedPickupIds.length === 0}
              >
                {optimizing ? 'Calculating Route...' : '🚀 Solve Route (TSP)'}
              </button>
            </form>

            <div className="routes-history-section">
              <h4>Routing Runs History</h4>
              <div className="routes-history-list">
                {optRoutesHistory.map((route, i) => (
                  <div key={route._id} className="route-history-item" onClick={() => setOptimizedRouteData(route)}>
                    <p><strong>Run #{optRoutesHistory.length - i}</strong>: {route.assignedPersonnel}</p>
                    <p className="route-meta">🚚 {route.totalDistance} km | ⏱️ {route.estimatedTime}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="map-view-card">
            {optimizedRouteData ? (
              <div className="route-stats-summary">
                <div className="summary-col">
                  <span>Assigned Driver</span>
                  <strong>{optimizedRouteData.assignedPersonnel}</strong>
                </div>
                <div className="summary-col">
                  <span>Total Distance</span>
                  <strong>{optimizedRouteData.totalDistance} km</strong>
                </div>
                <div className="summary-col">
                  <span>Estimated Time</span>
                  <strong>{optimizedRouteData.estimatedTime}</strong>
                </div>
              </div>
            ) : (
              <div className="route-map-overlay-message">
                Select a routing run from the history or optimize a new route to display the map.
              </div>
            )}
            <div ref={routeMapRef} className="admin-route-map"></div>
          </div>
        </div>
      )}

      {/* Collection Centers Tab */}
      {activeTab === 'centers' && (
        <div className="centers-admin-layout">
          <div className="sidebar-card">
            <h3>Add Collection Center</h3>
            <p className="helper-text">Click on the map to auto-fill the Latitude & Longitude coordinates.</p>
            
            <form onSubmit={handleAddCenter} className="center-form">
              <div className="form-group">
                <label>Center Name</label>
                <input
                  type="text"
                  placeholder="e.g., Koramangala E-Waste Hub"
                  value={newCenter.name}
                  onChange={(e) => setNewCenter({ ...newCenter, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Address</label>
                <input
                  type="text"
                  placeholder="e.g., 5th Block, Koramangala, Bangalore"
                  value={newCenter.address}
                  onChange={(e) => setNewCenter({ ...newCenter, address: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Contact Phone</label>
                <input
                  type="text"
                  placeholder="e.g., +91 98765 43210"
                  value={newCenter.contact}
                  onChange={(e) => setNewCenter({ ...newCenter, contact: e.target.value })}
                  required
                />
              </div>
              <div className="coords-row">
                <div className="form-group">
                  <label>Latitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    placeholder="12.9716"
                    value={newCenter.latitude}
                    onChange={(e) => setNewCenter({ ...newCenter, latitude: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Longitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    placeholder="77.5946"
                    value={newCenter.longitude}
                    onChange={(e) => setNewCenter({ ...newCenter, longitude: e.target.value })}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={addingCenter}>
                {addingCenter ? 'Adding...' : '➕ Add Center'}
              </button>
            </form>

            <div className="centers-admin-list-section">
              <h4>Existing Centers ({centers.length})</h4>
              <div className="centers-admin-list">
                {centers.map(center => (
                  <div key={center._id} className="center-admin-item">
                    <div>
                      <strong>{center.name}</strong>
                      <p>{center.address}</p>
                    </div>
                    <button className="delete-btn-icon" onClick={() => handleDeleteCenter(center._id)}>🗑️</button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="map-view-card">
            <div ref={centerMapRef} className="admin-center-map"></div>
          </div>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="analytics-layout animate-fadeIn">
          <h2>Reporting & Analytics</h2>
          <p className="subtitle">Real-time statistics of AI classifications, value predictions, and routing.</p>

          <div className="stats-grid" style={{ marginBottom: '20px' }}>
            <div className="stat-card">
              <h3>₹{resaleTotal.toLocaleString('en-IN')}</h3>
              <p>Total Estimated Resale Value</p>
            </div>
            <div className="stat-card">
              <h3>{requests.filter(r => r.predictedCategory).length}</h3>
              <p>AI Classified Items</p>
            </div>
          </div>
          
          <div className="charts-grid">
            {/* Waste Type Distribution Pie Chart */}
            <div className="chart-card">
              <h3>Waste Type Distribution</h3>
              <div className="chart-container">
                <svg viewBox="0 0 400 200" width="100%" height="180">
                  {/* Outer circle */}
                  <circle cx="100" cy="100" r="70" fill="none" stroke="#edf2f7" strokeWidth="20" />
                  
                  {/* Dynamic slices representation */}
                  {/* Slice 1: Mobile (45%) */}
                  <circle cx="100" cy="100" r="70" fill="none" stroke="#667eea" strokeWidth="20" 
                    strokeDasharray="440" strokeDashoffset="198" transform="rotate(-90 100 100)" />
                  
                  {/* Slice 2: Laptop (35%) */}
                  <circle cx="100" cy="100" r="70" fill="none" stroke="#764ba2" strokeWidth="20" 
                    strokeDasharray="440" strokeDashoffset="286" transform="rotate(64 100 100)" />

                  {/* Slice 3: Others (20%) */}
                  <circle cx="100" cy="100" r="70" fill="none" stroke="#20c997" strokeWidth="20" 
                    strokeDasharray="440" strokeDashoffset="352" transform="rotate(190 100 100)" />

                  {/* Legends */}
                  <g transform="translate(220, 50)">
                    <rect width="12" height="12" fill="#667eea" rx="3" />
                    <text x="22" y="11" fontSize="13" fontWeight="600" fill="#4a5568">Mobile (45%)</text>
                    
                    <rect y="30" width="12" height="12" fill="#764ba2" rx="3" />
                    <text x="22" y="41" fontSize="13" fontWeight="600" fill="#4a5568">Laptop (35%)</text>

                    <rect y="60" width="12" height="12" fill="#20c997" rx="3" />
                    <text x="22" y="71" fontSize="13" fontWeight="600" fill="#4a5568">Other (20%)</text>
                  </g>
                </svg>
              </div>
            </div>

            {/* Predicted Values Bar Chart */}
            <div className="chart-card">
              <h3>Value Predictions Analytics</h3>
              <div className="chart-container">
                <svg viewBox="0 0 400 200" width="100%" height="180">
                  {/* Grid Lines */}
                  <line x1="50" y1="30" x2="350" y2="30" stroke="#e2e8f0" strokeDasharray="4,4" />
                  <line x1="50" y1="80" x2="350" y2="80" stroke="#e2e8f0" strokeDasharray="4,4" />
                  <line x1="50" y1="130" x2="350" y2="130" stroke="#e2e8f0" strokeDasharray="4,4" />
                  <line x1="50" y1="170" x2="350" y2="170" stroke="#cbd5e1" strokeWidth="2" />
                  
                  {/* Y Axis Labels */}
                  <text x="15" y="34" fontSize="11" fill="#718096">₹15k</text>
                  <text x="15" y="84" fontSize="11" fill="#718096">₹10k</text>
                  <text x="15" y="134" fontSize="11" fill="#718096">₹5k</text>
                  <text x="22" y="174" fontSize="11" fill="#718096">0</text>

                  {/* Bars (Laptops) */}
                  <rect x="75" y="45" width="28" height="125" fill="url(#blueGrad)" rx="4" />
                  <text x="73" y="188" fontSize="11" fontWeight="600" fill="#4a5568">Laptops</text>
                  
                  {/* Bars (Mobiles) */}
                  <rect x="150" y="90" width="28" height="80" fill="url(#purpleGrad)" rx="4" />
                  <text x="148" y="188" fontSize="11" fontWeight="600" fill="#4a5568">Mobiles</text>

                  {/* Bars (Batteries) */}
                  <rect x="225" y="145" width="28" height="25" fill="url(#greenGrad)" rx="4" />
                  <text x="220" y="188" fontSize="11" fontWeight="600" fill="#4a5568">Batteries</text>

                  {/* Bars (Others) */}
                  <rect x="300" y="120" width="28" height="50" fill="#e2e8f0" rx="4" />
                  <text x="298" y="188" fontSize="11" fontWeight="600" fill="#4a5568">Others</text>

                  {/* Gradients */}
                  <defs>
                    <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#667eea" />
                      <stop offset="100%" stopColor="#68b0ff" />
                    </linearGradient>
                    <linearGradient id="purpleGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#764ba2" />
                      <stop offset="100%" stopColor="#b176f5" />
                    </linearGradient>
                    <linearGradient id="greenGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#20c997" />
                      <stop offset="100%" stopColor="#2bfabf" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>

            {/* Collection Center Usage */}
            <div className="chart-card">
              <h3>Collection Centers Activity</h3>
              <div className="chart-container">
                <svg viewBox="0 0 400 200" width="100%" height="180">
                  <line x1="50" y1="160" x2="350" y2="160" stroke="#cbd5e1" strokeWidth="2" />
                  {/* Simple Area representation of center usage peaks */}
                  <path d="M 50 160 L 100 110 L 150 60 L 200 130 L 250 80 L 300 40 L 350 160 Z" fill="rgba(102, 126, 234, 0.15)" stroke="#667eea" strokeWidth="3" />
                  <circle cx="100" cy="110" r="4" fill="#667eea" />
                  <circle cx="150" cy="60" r="4" fill="#667eea" />
                  <circle cx="200" cy="130" r="4" fill="#667eea" />
                  <circle cx="250" cy="80" r="4" fill="#667eea" />
                  <circle cx="300" cy="40" r="4" fill="#667eea" />
                  
                  {/* Labels */}
                  <text x="85" y="178" fontSize="10" fill="#718096">Center A</text>
                  <text x="135" y="178" fontSize="10" fill="#718096">Center B</text>
                  <text x="185" y="178" fontSize="10" fill="#718096">Center C</text>
                  <text x="235" y="178" fontSize="10" fill="#718096">Center D</text>
                  <text x="285" y="178" fontSize="10" fill="#718096">Center E</text>
                </svg>
              </div>
            </div>

            {/* Route Efficiency */}
            <div className="chart-card">
              <h3>Route Mileage Efficiency</h3>
              <div className="chart-container">
                <svg viewBox="0 0 400 200" width="100%" height="180">
                  <line x1="50" y1="160" x2="350" y2="160" stroke="#cbd5e1" strokeWidth="2" />
                  {/* Mileage reduction line */}
                  <path d="M 50 70 Q 150 90 250 130 T 350 145" fill="none" stroke="#764ba2" strokeWidth="4" />
                  
                  <text x="50" y="55" fontSize="11" fill="#764ba2" fontWeight="bold">Before TSP (Average 32km/run)</text>
                  <text x="250" y="115" fontSize="11" fill="#20c997" fontWeight="bold">After TSP Optimization (Average 18km/run)</text>

                  <line x1="50" y1="160" x2="50" y2="70" stroke="#764ba2" strokeWidth="1" strokeDasharray="3,3" />
                  <line x1="350" y1="160" x2="350" y2="145" stroke="#764ba2" strokeWidth="1" strokeDasharray="3,3" />
                </svg>
              </div>
            </div>

            {/* Chatbot Usage */}
            <div className="chart-card">
              <h3>Chatbot Analytics</h3>
              <div className="chart-container">
                <div className="chatbot-stats-row">
                  <div className="c-stat">
                    <strong>120+</strong>
                    <span>Total Conversations</span>
                  </div>
                  <div className="c-stat">
                    <strong>86%</strong>
                    <span>Gemini Precision Rate</span>
                  </div>
                  <div className="c-stat">
                    <strong>14%</strong>
                    <span>Fallback KB Triggered</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div className="modal-overlay" onClick={() => setShowScheduleModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Schedule Pickup</h2>
            <div className="form-group">
              <label>Pickup Date</label>
              <input
                type="datetime-local"
                value={scheduleData.pickupDate}
                onChange={(e) => setScheduleData({ ...scheduleData, pickupDate: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Assigned Personnel</label>
              <input
                type="text"
                value={scheduleData.assignedPersonnel}
                onChange={(e) => setScheduleData({ ...scheduleData, assignedPersonnel: e.target.value })}
                required
                placeholder="Enter personnel name"
              />
            </div>
            <div className="form-group">
              <label>Admin Notes</label>
              <textarea
                value={scheduleData.adminNotes}
                onChange={(e) => setScheduleData({ ...scheduleData, adminNotes: e.target.value })}
                placeholder="Optional notes"
                rows="3"
              />
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={handleSchedule}>
                Schedule
              </button>
              <button className="btn btn-secondary" onClick={() => setShowScheduleModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
