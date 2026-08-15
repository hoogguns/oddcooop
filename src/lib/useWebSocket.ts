import { useEffect, useRef, useState, useCallback } from 'react';
import { Order, OrderEvent, DriverLocation } from '../types.js';

export interface WebSocketState {
  isConnected: boolean;
  lastMessageTime: string | null;
  activeLocations: Record<string, DriverLocation>; // order_id -> DriverLocation
  recentEvents: Array<{
    id: string;
    type: string;
    message: string;
    timestamp: string;
  }>;
}

export function useOrderTrackingWebSocket(options?: {
  partnerId?: string;
  driverId?: string;
  onOrderUpdated?: (order: Order, event?: OrderEvent) => void;
  onDriverLocationUpdated?: (location: DriverLocation) => void;
}) {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [activeLocations, setActiveLocations] = useState<Record<string, DriverLocation>>({});
  const [recentEvents, setRecentEvents] = useState<Array<{ id: string; type: string; message: string; timestamp: string }>>([]);
  
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    if (socketRef.current && (socketRef.current.readyState === WebSocket.OPEN || socketRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        // Subscribe to partner or driver updates
        if (options?.partnerId || options?.driverId) {
          ws.send(
            JSON.stringify({
              type: 'subscribe',
              partnerId: options?.partnerId,
              driverId: options?.driverId
            })
          );
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'connected') {
            if (data.active_locations && Array.isArray(data.active_locations)) {
              const locMap: Record<string, DriverLocation> = {};
              data.active_locations.forEach((loc: DriverLocation) => {
                locMap[loc.order_id] = loc;
              });
              setActiveLocations(locMap);
            }
          } else if (data.type === 'order_updated') {
            const updatedOrder: Order = data.order;
            const orderEvent: OrderEvent | undefined = data.event;
            
            // Trigger callback
            options?.onOrderUpdated?.(updatedOrder, orderEvent);

            // Add to audit event feed
            const eventMsg = `Order #${updatedOrder.order_number} status changed to ${updatedOrder.status.toUpperCase()}`;
            setRecentEvents((prev) => [
              {
                id: 'evt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                type: 'order_status',
                message: eventMsg,
                timestamp: new Date().toLocaleTimeString()
              },
              ...prev.slice(0, 15)
            ]);
          } else if (data.type === 'driver_location_updated') {
            const loc: DriverLocation = data.location;
            if (loc && loc.order_id) {
              setActiveLocations((prev) => ({
                ...prev,
                [loc.order_id]: loc
              }));
              options?.onDriverLocationUpdated?.(loc);
            }
          }
        } catch (err) {
          console.error('WebSocket message parsing error:', err);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        socketRef.current = null;
        // Auto-reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 3000);
      };

      ws.onerror = (err) => {
        console.warn('WebSocket connection error:', err);
      };
    } catch (err) {
      console.error('Failed to initiate WebSocket connection:', err);
    }
  }, [options?.partnerId, options?.driverId]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [connect]);

  const sendLocationUpdate = useCallback((locationData: Partial<DriverLocation> & { order_id: string }) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'update_driver_location',
          ...locationData
        })
      );
    }
  }, []);

  const subscribeOrder = useCallback((orderId: string) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'subscribe_order',
          orderId
        })
      );
    }
  }, []);

  return {
    isConnected,
    activeLocations,
    recentEvents,
    sendLocationUpdate,
    subscribeOrder
  };
}
