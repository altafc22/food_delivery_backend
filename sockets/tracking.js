const WebSocket = require("ws");
const { RiderLocation } = require("../models");

// In-memory store matches Ktor `trackingSessions`
const trackingSessions = new Map(); // key: orderId, value: Set of sessions

function setupWebSockets(server) {
  const wss = new WebSocket.Server({ server, path: "/track" });

  wss.on("connection", (ws, req) => {
    // Parse orderId from URL: /track/{orderId}
    // Note: 'ws' library path handling is global, we parse req.url manually
    const match = req.url.match(/\/track\/(.+)/);
    if (!match) {
      ws.close();
      return;
    }
    const orderId = match[1];

    // Start Tracking
    if (!trackingSessions.has(orderId)) {
      trackingSessions.set(orderId, new Set());
    }
    trackingSessions.get(orderId).add(ws);

    ws.on("message", async (message) => {
      try {
        const data = JSON.parse(message);
        // Handle LocationUpdate
        if (data.latitude && data.longitude) {
          // Update DB
          await RiderLocation.update(
            {
              latitude: data.latitude,
              longitude: data.longitude,
              lastUpdated: new Date(),
            },
            { where: { riderId: data.riderId } },
          );

          // Broadcast
          const sessions = trackingSessions.get(orderId);
          if (sessions) {
            sessions.forEach((client) => {
              if (client.readyState === WebSocket.OPEN) {
                // Logic to calculate path/polyline goes here
                // (omitted for brevity, requires Google Maps Polyline utility)
                client.send(JSON.stringify(data)); // Echoing for now
              }
            });
          }
        }
      } catch (e) {
        console.error("WS Error", e);
      }
    });

    ws.on("close", () => {
      const sessions = trackingSessions.get(orderId);
      if (sessions) {
        sessions.delete(ws);
        if (sessions.size === 0) trackingSessions.delete(orderId);
      }
    });
  });
}

module.exports = setupWebSockets;
