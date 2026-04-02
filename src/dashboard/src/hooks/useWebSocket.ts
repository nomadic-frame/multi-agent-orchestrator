import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

interface WebSocketState<T> {
  data: T | null;
  isConnected: boolean;
  error: Error | null;
}

export function useWebSocket<T>(url: string, eventName: string): WebSocketState<T> {
  const [state, setState] = useState<WebSocketState<T>>({
    data: null,
    isConnected: false,
    error: null,
  });
  const socketRef = useRef<Socket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    try {
      socketRef.current = io(url, {
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      });

      socketRef.current.on('connect', () => {
        console.log('WebSocket connected');
        setState(prev => ({ ...prev, isConnected: true, error: null }));
      });

      socketRef.current.on('disconnect', (reason) => {
        console.log('WebSocket disconnected:', reason);
        setState(prev => ({ ...prev, isConnected: false }));
        
        if (reason === 'io server disconnect') {
          reconnectTimeoutRef.current = setTimeout(() => {
            socketRef.current?.connect();
          }, 5000);
        }
      });

      socketRef.current.on(eventName, (data: T) => {
        setState(prev => ({ ...prev, data }));
      });

      socketRef.current.on('error', (error: Error) => {
        console.error('WebSocket error:', error);
        setState(prev => ({ ...prev, error }));
      });

      socketRef.current.on('connect_error', (error) => {
        console.error('WebSocket connection error:', error);
        setState(prev => ({ ...prev, error, isConnected: false }));
      });

    } catch (error) {
      setState(prev => ({ 
        ...prev, 
        error: error instanceof Error ? error : new Error('Unknown error') 
      }));
    }
  }, [url, eventName]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      socketRef.current?.disconnect();
    };
  }, [connect]);

  return state;
}
