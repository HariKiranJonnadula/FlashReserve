import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const wsUrl = import.meta.env.VITE_WS_URL || window.location.origin;
    socket = io(wsUrl, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('⚡ Connected to FlashReserve WebSocket Gateway:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('🔌 Disconnected from WebSocket Gateway:', reason);
    });
  }

  return socket;
};

export const subscribeToEvent = (eventId: string) => {
  const s = getSocket();
  if (s.connected) {
    s.emit('subscribe_event', { eventId });
  } else {
    s.once('connect', () => {
      s.emit('subscribe_event', { eventId });
    });
  }
};

export const unsubscribeFromEvent = (eventId: string) => {
  const s = getSocket();
  if (s.connected) {
    s.emit('unsubscribe_event', { eventId });
  }
};
