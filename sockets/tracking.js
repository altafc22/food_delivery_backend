const WebSocket = require("ws");
const polyline = require("@mapbox/polyline");
const { RiderLocation, Order, sequelize } = require("../models");
const RiderService = require("../services/RiderService");

// Store: Map<orderId, Set<Session>>
const trackingSessions = new Map();
// Store: Map<orderId, cachedPath>
const lastCalculatedPaths = new Map();

const DEVIATION_THRESHOLD = 100; // meters

function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function trimPolyline(encodedPath, lat, lon) {
  const points = polyline.decode(encodedPath); // [[lat, lng], ...]
  let closestIndex = 0;
  let minDst = Number.MAX_VALUE;

  points.forEach((pt, index) => {
    const d = calculateDistanceMeters(lat, lon, pt[0], pt[1]);
    if (d < minDst) {
      minDst = d;
      closestIndex = index;
    }
  });

  const remaining = points.slice(closestIndex);
  // Add current pos to start
  remaining.unshift([lat, lon]);
  return polyline.encode(remaining);
}

function setupWebSockets(server) {
  const wss = new WebSocket.Server({ server, path: "/track" });

  wss.on("connection", async (ws, req) => {
    const match = req.url.match(/\/track\/(.+)/);
    if (!match) return ws.close();
    const orderId = match[1];

    // Add to session
    if (!trackingSessions.has(orderId))
      trackingSessions.set(orderId, new Set());
    trackingSessions.get(orderId).add(ws);

    // Send Initial State
    try {
      const order = await Order.findByPk(orderId);
      if (order && order.riderId) {
        const path = await RiderService.getDeliveryPath(order.riderId, orderId);
        lastCalculatedPaths.set(orderId, path);
        ws.send(JSON.stringify(path));
      }
    } catch (e) {
      console.error("WS Init Error", e);
    }

    ws.on("message", async (msg) => {
      try {
        const update = JSON.parse(msg);
        await RiderService.updateLocation(
          update.riderId,
          update.latitude,
          update.longitude,
        );

        let path = lastCalculatedPaths.get(orderId);

        // Recalculate logic
        if (!path) {
          path = await RiderService.getDeliveryPath(update.riderId, orderId);
        } else {
          const dev = calculateDeviation(
            update.latitude,
            update.longitude,
            path.polyline,
          );
          if (dev > DEVIATION_THRESHOLD) {
            path = await RiderService.getDeliveryPath(update.riderId, orderId);
          } else {
            // Just trim
            path.polyline = trimPolyline(
              path.polyline,
              update.latitude,
              update.longitude,
            );
            path.currentLocation = {
              latitude: update.latitude,
              longitude: update.longitude,
            };
          }
        }

        lastCalculatedPaths.set(orderId, path);

        // Broadcast
        const sessions = trackingSessions.get(orderId);
        if (sessions)
          sessions.forEach((s) => {
            if (s.readyState === WebSocket.OPEN) s.send(JSON.stringify(path));
          });
      } catch (e) {
        console.error("WS Msg Error", e);
      }
    });

    ws.on("close", () => {
      const sessions = trackingSessions.get(orderId);
      if (sessions) {
        sessions.delete(ws);
        if (sessions.size === 0) {
          trackingSessions.delete(orderId);
          lastCalculatedPaths.delete(orderId);
        }
      }
    });
  });
}

function calculateDeviation(lat, lng, encoded) {
  const points = polyline.decode(encoded);
  let minD = Number.MAX_VALUE;
  points.forEach((pt) => {
    const d = calculateDistanceMeters(lat, lng, pt[0], pt[1]);
    if (d < minD) minD = d;
  });
  return minD;
}

module.exports = setupWebSockets;
