import { ENV } from './env.js';

const normalizeOrigin = (url = '') => url.trim().replace(/\/+$/, '');

export const corsOptions = {
  origin: (origin, callback) => {
    const envOrigins = (ENV.CLIENT_URL || '')
      .split(',')
      .map(normalizeOrigin)
      .filter(Boolean);

    const allowedOrigins = [
      ...envOrigins,
      'http://localhost:5173',
      'http://localhost:3000',
      'http://127.0.0.1:5173',
    ];

    const normalizedOrigin = normalizeOrigin(origin || '');
    if (!origin || allowedOrigins.includes(normalizedOrigin)) {
      callback(null, true);
    } else {
      callback(new Error('Blocked by CORS policy'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
