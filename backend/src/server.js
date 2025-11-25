import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import servicesRoutes from './routes/services.js';
import availabilitiesRoutes from './routes/availabilities.js';
import bookingsRoutes from './routes/bookings.js';
import searchRoutes from './routes/search.js';
import reviewsRoutes from './routes/reviews.js';
import discountsRoutes from './routes/discounts.js';
import { authenticate } from './middleware/auth.js';
import { initializeIndex, indexAllServices } from './services/searchService.js';

dotenv.config();

const fastify = Fastify({
  logger: true
});

// Plugins
await fastify.register(cors, {
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    process.env.FRONTEND_URL
  ].filter(Boolean)
});

await fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'your-secret-key'
});

await fastify.register(multipart, {
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880 // 5MB
  }
});

// Decorate fastify with authenticate method
fastify.decorate('authenticate', authenticate);

// Routes
await fastify.register(authRoutes);
await fastify.register(servicesRoutes);
await fastify.register(availabilitiesRoutes);
await fastify.register(bookingsRoutes);
await fastify.register(searchRoutes);
await fastify.register(reviewsRoutes);
await fastify.register(discountsRoutes);

// Health check
fastify.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Start server
const start = async () => {
  try {
    // Initialize Elasticsearch
    await initializeIndex();
    
    // Index existing services
    setTimeout(() => {
      indexAllServices();
    }, 2000);
    
    const port = parseInt(process.env.PORT) || 3001;
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 Server running on http://localhost:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
