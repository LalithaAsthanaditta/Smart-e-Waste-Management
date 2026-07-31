const express = require('express');
const Route = require('../models/Route');
const Request = require('../models/Request');
const { adminAuth } = require('../middleware/auth');
const { solveTSP } = require('../services/RouteOptimizationService');

const router = express.Router();

// POST /api/routes/optimize - Optimize pickup routes for an admin
router.post('/optimize', adminAuth, async (req, res) => {
  try {
    const { pickupIds, assignedPersonnel } = req.body;

    if (!pickupIds || !Array.isArray(pickupIds) || pickupIds.length === 0) {
      return res.status(400).json({ message: 'Pickup IDs are required' });
    }

    if (!assignedPersonnel) {
      return res.status(400).json({ message: 'Assigned personnel name is required' });
    }

    // Depot Coordinates (Bangalore default Collection Center)
    const depotCoords = [77.5946, 12.9716]; 
    const depotAddress = 'Central E-Waste Collection Depot, MG Road, Bangalore';

    // Fetch requests and populate user
    const requests = await Request.find({ _id: { $in: pickupIds } }).populate('user');
    
    if (requests.length === 0) {
      return res.status(404).json({ message: 'No valid requests found' });
    }

    // Format nodes for TSP
    const pickups = requests.map(req => {
      // Determine coordinates from user's location, fallback to slightly randomized depot offset
      let coords = depotCoords;
      if (req.user && req.user.location && req.user.location.coordinates) {
        coords = req.user.location.coordinates;
      } else {
        // Random offset for demo data
        const hash = req._id.toString().split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        coords = [depotCoords[0] + (hash % 20 - 10) * 0.005, depotCoords[1] + (hash % 15 - 7) * 0.005];
      }

      return {
        requestId: req._id,
        deviceName: req.deviceName,
        address: req.user ? req.user.address : 'Unknown Address',
        coords: coords
      };
    });

    // Solve TSP Nearest Neighbor
    const tspResult = solveTSP(depotCoords, pickups);

    // Build the optimizedRoute array for Database Schema
    const dbRouteSequence = [];
    
    // Add start depot
    dbRouteSequence.push({
      requestId: null,
      deviceName: 'Collection Depot (Start)',
      address: depotAddress,
      latitude: depotCoords[1],
      longitude: depotCoords[0],
      sequence: 0
    });

    // Add visits
    tspResult.tour.forEach((node, idx) => {
      dbRouteSequence.push({
        requestId: node.requestId,
        deviceName: node.deviceName,
        address: node.address,
        latitude: node.coords[1],
        longitude: node.coords[0],
        sequence: idx + 1
      });
    });

    // Add end depot
    dbRouteSequence.push({
      requestId: null,
      deviceName: 'Collection Depot (End)',
      address: depotAddress,
      latitude: depotCoords[1],
      longitude: depotCoords[0],
      sequence: tspResult.tour.length + 1
    });

    // Get OSRM path geometries if possible
    let routeGeometry = null;
    try {
      // Build coordinates string: "lng,lat;lng,lat;..."
      const coordsString = [depotCoords, ...tspResult.tour.map(n => n.coords), depotCoords]
        .map(c => `${c[0]},${c[1]}`)
        .join(';');

      const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;
      const response = await fetch(osrmUrl);
      const data = await response.json();
      
      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        routeGeometry = data.routes[0].geometry;
      }
    } catch (osrmErr) {
      console.warn('OSRM mapping failed, falling back to straight-line navigation path:', osrmErr.message);
    }

    // Estimate time string
    const hours = Math.floor(tspResult.estimatedTimeMins / 60);
    const mins = tspResult.estimatedTimeMins % 60;
    const estTimeString = hours > 0 ? `${hours} hr ${mins} mins` : `${mins} mins`;

    // Save route to database
    const route = new Route({
      optimizedRoute: dbRouteSequence,
      totalDistance: Math.round(tspResult.totalDistance * 10) / 10,
      estimatedTime: estTimeString,
      pickups: pickupIds,
      assignedPersonnel: assignedPersonnel,
      status: 'Pending'
    });

    await route.save();

    // Update statuses of the requests to "Scheduled"
    await Request.updateMany(
      { _id: { $in: pickupIds } },
      { 
        $set: { 
          status: 'Scheduled',
          assignedPersonnel: assignedPersonnel,
          pickupDate: new Date(Date.now() + 24 * 60 * 60 * 1000) // Default: scheduled for tomorrow
        } 
      }
    );

    res.status(201).json({
      message: 'Route optimized and saved successfully',
      route: {
        id: route._id,
        optimizedRoute: dbRouteSequence,
        totalDistance: route.totalDistance,
        estimatedTime: route.estimatedTime,
        assignedPersonnel: route.assignedPersonnel,
        routeGeometry: routeGeometry // Send geojson road path back to frontend Leaflet
      }
    });

  } catch (error) {
    console.error('Route optimization error:', error);
    res.status(500).json({ message: 'Server error optimizing routes' });
  }
});

// GET /api/routes/my-route - Get active optimized route tracking for user
router.get('/my-route', require('../middleware/auth').auth, async (req, res) => {
  try {
    const myScheduledRequests = await Request.find({ user: req.user._id, status: 'Scheduled' });
    if (myScheduledRequests.length === 0) {
      return res.json({ route: null });
    }

    const requestIds = myScheduledRequests.map(r => r._id);

    const route = await Route.findOne({ 
      pickups: { $in: requestIds },
      status: 'Pending'
    });

    if (!route) {
      return res.json({ route: null });
    }

    // Fetch road path geometry from OSRM
    let routeGeometry = null;
    try {
      const depotCoords = [77.5946, 12.9716];
      const tourNodes = route.optimizedRoute.filter(node => node.sequence > 0 && node.requestId !== null);
      const coordsString = [depotCoords, ...tourNodes.map(n => [n.longitude, n.latitude]), depotCoords]
        .map(c => `${c[0]},${c[1]}`)
        .join(';');

      const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;
      const response = await fetch(osrmUrl);
      const data = await response.json();
      
      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        routeGeometry = data.routes[0].geometry;
      }
    } catch (osrmErr) {
      console.warn('OSRM mapping failed for user:', osrmErr.message);
    }

    res.json({
      route: {
        id: route._id,
        optimizedRoute: route.optimizedRoute,
        totalDistance: route.totalDistance,
        estimatedTime: route.estimatedTime,
        assignedPersonnel: route.assignedPersonnel,
        routeGeometry
      }
    });
  } catch (error) {
    console.error('Get user route error:', error);
    res.status(500).json({ message: 'Server error fetching tracking route' });
  }
});

// GET /api/routes - Get all optimized routes
router.get('/', adminAuth, async (req, res) => {
  try {
    const routes = await Route.find().sort({ createdAt: -1 }).populate('pickups');
    res.json({ routes });
  } catch (error) {
    console.error('Get routes error:', error);
    res.status(500).json({ message: 'Server error fetching routes' });
  }
});

module.exports = router;
