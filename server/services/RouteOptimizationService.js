const Request = require('../models/Request');

// Haversine formula to calculate distance in km between two coordinates
function getHaversineDistance(coords1, coords2) {
  const [lon1, lat1] = coords1;
  const [lon2, lat2] = coords2;
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
}

/**
 * Solves Travelling Salesperson Problem (TSP) using Nearest Neighbor heuristic.
 * Starts from a depot, visits all pickup coordinates, and returns.
 */
function solveTSP(depotCoords, pickups) {
  const unvisited = [...pickups];
  const tour = [];
  let currentCoords = depotCoords;
  let totalDistance = 0;

  while (unvisited.length > 0) {
    let nearestIdx = -1;
    let minDistance = Infinity;

    for (let i = 0; i < unvisited.length; i++) {
      const dist = getHaversineDistance(currentCoords, unvisited[i].coords);
      if (dist < minDistance) {
        minDistance = dist;
        nearestIdx = i;
      }
    }

    const nextNode = unvisited.splice(nearestIdx, 1)[0];
    totalDistance += minDistance;
    tour.push({
      ...nextNode,
      distanceFromPrevious: minDistance
    });
    currentCoords = nextNode.coords;
  }

  // Return to depot
  const returnDist = getHaversineDistance(currentCoords, depotCoords);
  totalDistance += returnDist;

  return {
    tour,
    totalDistance,
    estimatedTimeMins: Math.round(totalDistance * 3) + (tour.length * 10) // Approx 3 mins per km + 10 mins per pickup
  };
}

module.exports = {
  getHaversineDistance,
  solveTSP
};
