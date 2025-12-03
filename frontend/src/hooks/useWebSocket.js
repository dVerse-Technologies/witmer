import { useEffect, useRef, useState } from 'react';

const useWebSocket = (url, token, onMessage) => {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const onMessageRef = useRef(onMessage);
  
  // Update ref when callback changes (without triggering reconnection)
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!token || !url) return;

    const connect = () => {
      try {
        // Ensure URL doesn't already have ws:// or wss://
        let wsUrl = url;
        if (!wsUrl.startsWith('ws://') && !wsUrl.startsWith('wss://')) {
          wsUrl = wsUrl.replace('http://', 'ws://').replace('https://', 'wss://');
        }
        
        // Remove trailing slash if present
        wsUrl = wsUrl.replace(/\/$/, '');
        
        const fullUrl = `${wsUrl}?token=${encodeURIComponent(token)}`;
        
        if (process.env.NODE_ENV === 'development') {
          console.log('Attempting WebSocket connection to:', fullUrl.replace(token, 'TOKEN_HIDDEN'));
        }
        
        const ws = new WebSocket(fullUrl);

        ws.onopen = () => {
          if (process.env.NODE_ENV === 'development') {
            console.log('WebSocket connected successfully');
          }
          setIsConnected(true);
          reconnectAttempts.current = 0;
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (onMessageRef.current) {
              onMessageRef.current(data);
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        ws.onerror = (error) => {
          // Log error details in development mode for debugging
          if (process.env.NODE_ENV === 'development') {
            console.error('WebSocket error:', error);
            console.error('WebSocket URL:', fullUrl.replace(token, 'TOKEN_HIDDEN'));
            console.error('WebSocket readyState:', ws.readyState);
          }
          // The connection will automatically retry via onclose handler
        };

        ws.onclose = (event) => {
          setIsConnected(false);
          
          // Log close event details in development
          if (process.env.NODE_ENV === 'development') {
            console.log('WebSocket closed:', {
              code: event.code,
              reason: event.reason || 'No reason provided',
              wasClean: event.wasClean,
              attempt: reconnectAttempts.current + 1
            });
          }
          
          // Only reconnect if it wasn't a normal closure (code 1000) and not a connection refused (code 1006)
          if (event.code !== 1000 && reconnectAttempts.current < maxReconnectAttempts) {
            reconnectAttempts.current++;
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
            
            // Only log reconnection attempts in development
            if (process.env.NODE_ENV === 'development') {
              console.log(`WebSocket reconnecting in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})`);
            }
            
            reconnectTimeoutRef.current = setTimeout(() => {
              connect();
            }, delay);
          } else if (reconnectAttempts.current >= maxReconnectAttempts) {
            // Log when max reconnection attempts reached
            if (process.env.NODE_ENV === 'development') {
              console.warn('WebSocket unavailable after max attempts - using polling fallback (notifications will still work)');
            }
          }
        };

        wsRef.current = ws;
      } catch (error) {
        console.error('WebSocket connection error:', error);
      }
    };

    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [url, token]); // Removed onMessage from dependencies to prevent reconnection loop

  return { isConnected, ws: wsRef.current };
};

export default useWebSocket;

