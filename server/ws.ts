import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { Order, OrderStatus, OrderEvent, DriverLocation } from '../src/types.js';

interface ExtendedWebSocket extends WebSocket {
  isAlive?: boolean;
  partnerId?: string;
  driverId?: string;
  subscribedOrders?: Set<string>;
}

class RealtimeHub {
  private wss: WebSocketServer | null = null;
  private activeLocations: Map<string, DriverLocation> = new Map(); // order_id -> DriverLocation
  private locationIntervals: Map<string, NodeJS.Timeout> = new Map();

  public init(server: HttpServer) {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: ExtendedWebSocket) => {
      ws.isAlive = true;
      ws.subscribedOrders = new Set();

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      // Send initial connection ACK and existing driver locations
      this.sendToClient(ws, {
        type: 'connected',
        timestamp: new Date().toISOString(),
        active_locations: Array.from(this.activeLocations.values())
      });

      ws.on('message', (rawMessage: string) => {
        try {
          const data = JSON.parse(rawMessage.toString());
          this.handleClientMessage(ws, data);
        } catch (err) {
          console.error('WebSocket client message parse error:', err);
        }
      });

      ws.on('close', () => {
        // Cleanup on socket disconnect
      });
    });

    // Heartbeat ping interval to keep connection alive
    const pingInterval = setInterval(() => {
      if (!this.wss) return;
      this.wss.clients.forEach((client) => {
        const extWs = client as ExtendedWebSocket;
        if (extWs.isAlive === false) return extWs.terminate();
        extWs.isAlive = false;
        extWs.ping();
      });
    }, 30000);

    this.wss.on('close', () => {
      clearInterval(pingInterval);
    });
  }

  private handleClientMessage(ws: ExtendedWebSocket, msg: any) {
    if (!msg || !msg.type) return;

    if (msg.type === 'subscribe') {
      if (msg.partnerId) ws.partnerId = msg.partnerId;
      if (msg.driverId) ws.driverId = msg.driverId;
      this.sendToClient(ws, { type: 'subscribed', partnerId: ws.partnerId, driverId: ws.driverId });
    } else if (msg.type === 'subscribe_order' && msg.orderId) {
      ws.subscribedOrders?.add(msg.orderId);
      // If there's already a location for this order, send immediately
      const loc = this.activeLocations.get(msg.orderId);
      if (loc) {
        this.sendToClient(ws, { type: 'driver_location_updated', location: loc });
      }
    } else if (msg.type === 'update_driver_location') {
      const { order_id, driver_id, driver_name, lat, lng, progress_percent, speed_mph, eta_minutes, current_street } = msg;
      if (order_id) {
        this.updateDriverLocation({
          order_id,
          driver_id: driver_id || ws.driverId || 'driver_1',
          driver_name: driver_name || 'Courier',
          lat: lat || 41.1874,
          lng: lng || -111.9750,
          progress_percent: progress_percent ?? 50,
          speed_mph: speed_mph ?? 28,
          eta_minutes: eta_minutes ?? 12,
          current_street: current_street || 'Washington Blvd',
          heading_deg: Math.floor(Math.random() * 360),
          status: msg.status || 'en_route',
          updated_at: new Date().toISOString()
        });
      }
    }
  }

  public broadcastOrderUpdate(order: Order, event?: OrderEvent) {
    const payload = {
      type: 'order_updated',
      order,
      event,
      timestamp: new Date().toISOString()
    };

    // Auto trigger or manage driver movement simulation when en_route
    if (order.status === 'en_route') {
      this.startDriverSimulation(order);
    } else if (order.status === 'arrived' || order.status === 'verified' || order.status === 'paid' || order.status === 'cancelled') {
      this.stopDriverSimulation(order.id, order.status);
    }

    this.broadcast(payload);
  }

  public updateDriverLocation(location: DriverLocation) {
    this.activeLocations.set(location.order_id, location);
    this.broadcast({
      type: 'driver_location_updated',
      location,
      timestamp: new Date().toISOString()
    });
  }

  public getDriverLocation(orderId: string): DriverLocation | undefined {
    return this.activeLocations.get(orderId);
  }

  public getAllLocations(): DriverLocation[] {
    return Array.from(this.activeLocations.values());
  }

  private startDriverSimulation(order: Order) {
    if (this.locationIntervals.has(order.id)) return;

    // Simulated route waypoints from starting point to pickup address (e.g. Ogden Hub 84405)
    const baseLat = 41.2230;
    const baseLng = -111.9700;
    const destLat = 41.1874;
    const destLng = -111.9750;

    let step = 0;
    const totalSteps = 40;

    const streets = [
      'Washington Blvd',
      '25th Street',
      'Harrison Blvd',
      'Wall Ave',
      'Riverdale Rd',
      'I-15 Express'
    ];

    const timer = setInterval(() => {
      step = (step + 1) % (totalSteps + 1);
      const progress = Math.min(100, Math.round((step / totalSteps) * 100));
      const currentLat = baseLat + (destLat - baseLat) * (progress / 100) + (Math.random() - 0.5) * 0.0005;
      const currentLng = baseLng + (destLng - baseLng) * (progress / 100) + (Math.random() - 0.5) * 0.0005;
      const eta = Math.max(1, Math.round(15 * (1 - progress / 100)));
      const street = streets[Math.floor((progress / 100) * (streets.length - 1))];

      const loc: DriverLocation = {
        order_id: order.id,
        driver_id: order.driver_id || 'driver_1',
        driver_name: order.driver_name || 'Marcus Vance',
        lat: Number(currentLat.toFixed(6)),
        lng: Number(currentLng.toFixed(6)),
        progress_percent: progress,
        speed_mph: progress === 100 ? 0 : Math.floor(22 + Math.random() * 12),
        eta_minutes: progress === 100 ? 0 : eta,
        current_street: progress === 100 ? 'Arrived at Pickup Address' : street,
        heading_deg: 45,
        status: progress === 100 ? 'arrived' : 'en_route',
        updated_at: new Date().toISOString()
      };

      this.updateDriverLocation(loc);

      if (progress >= 100) {
        clearInterval(timer);
        this.locationIntervals.delete(order.id);
      }
    }, 3000);

    this.locationIntervals.set(order.id, timer);
  }

  private stopDriverSimulation(orderId: string, newStatus: OrderStatus) {
    if (this.locationIntervals.has(orderId)) {
      clearInterval(this.locationIntervals.get(orderId));
      this.locationIntervals.delete(orderId);
    }
    const loc = this.activeLocations.get(orderId);
    if (loc) {
      loc.status = newStatus;
      loc.progress_percent = 100;
      loc.speed_mph = 0;
      loc.eta_minutes = 0;
      loc.updated_at = new Date().toISOString();
      this.updateDriverLocation(loc);
    }
  }

  private sendToClient(ws: WebSocket, data: any) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  private broadcast(data: any) {
    if (!this.wss) return;
    const jsonStr = JSON.stringify(data);
    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(jsonStr);
      }
    });
  }
}

export const realtimeHub = new RealtimeHub();
