import { z } from 'zod';
import pool from '../database/connection.js';
import { requireRole } from '../middleware/auth.js';

const createServiceSchema = z.object({
  service_type_id: z.number().int().positive(),
  name: z.string().min(3),
  description: z.string(),
  photos: z.array(z.string()).optional()
});

const createVariationSchema = z.object({
  name: z.string().min(3),
  price: z.number().positive(),
  duration_minutes: z.number().int().positive()
});

export default async function servicesRoutes(fastify) {
  // Get all service types
  fastify.get('/service-types', async (request, reply) => {
    try {
      const result = await pool.query(
        'SELECT * FROM service_types ORDER BY name'
      );
      return reply.send({ serviceTypes: result.rows });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get available cities
  fastify.get('/cities', async (request, reply) => {
    try {
      const result = await pool.query(
        `SELECT DISTINCT city, state 
         FROM users 
         WHERE role = 'provider' AND city IS NOT NULL 
         ORDER BY city`
      );
      return reply.send({ cities: result.rows });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Create service (provider only)
  fastify.post('/services', {
    onRequest: [requireRole('provider')]
  }, async (request, reply) => {
    try {
      const data = createServiceSchema.parse(request.body);
      
      const result = await pool.query(
        `INSERT INTO services (provider_id, service_type_id, name, description, photos) 
         VALUES ($1, $2, $3, $4, $5) 
         RETURNING *`,
        [request.user.id, data.service_type_id, data.name, data.description, data.photos || []]
      );
      
      return reply.code(201).send({ service: result.rows[0] });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.errors });
      }
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get provider's services
  fastify.get('/provider/services', {
    onRequest: [requireRole('provider')]
  }, async (request, reply) => {
    try {
      const result = await pool.query(
        `SELECT s.*, st.name as service_type_name,
         (SELECT json_agg(sv.*) FROM service_variations sv WHERE sv.service_id = s.id AND sv.active = true) as variations
         FROM services s
         JOIN service_types st ON s.service_type_id = st.id
         WHERE s.provider_id = $1
         ORDER BY s.created_at DESC`,
        [request.user.id]
      );
      
      return reply.send({ services: result.rows });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Add variation to service
  fastify.post('/services/:serviceId/variations', {
    onRequest: [requireRole('provider')]
  }, async (request, reply) => {
    try {
      const { serviceId } = request.params;
      const data = createVariationSchema.parse(request.body);
      
      // Verify service belongs to provider
      const serviceCheck = await pool.query(
        'SELECT id FROM services WHERE id = $1 AND provider_id = $2',
        [serviceId, request.user.id]
      );
      
      if (serviceCheck.rows.length === 0) {
        return reply.code(404).send({ error: 'Service not found' });
      }
      
      const result = await pool.query(
        `INSERT INTO service_variations (service_id, name, price, duration_minutes) 
         VALUES ($1, $2, $3, $4) 
         RETURNING *`,
        [serviceId, data.name, data.price, data.duration_minutes]
      );
      
      return reply.code(201).send({ variation: result.rows[0] });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.errors });
      }
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get all services (public)
  fastify.get('/services', async (request, reply) => {
    try {
      const { type, search, city, state } = request.query;
      
      let query = `
        SELECT s.*, st.name as service_type_name, st.icon as service_type_icon,
        u.name as provider_name, u.city, u.state,
        (SELECT json_agg(sv.*) FROM service_variations sv WHERE sv.service_id = s.id AND sv.active = true) as variations,
        (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.provider_id = s.provider_id) as avg_rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.provider_id = s.provider_id) as review_count
        FROM services s
        JOIN service_types st ON s.service_type_id = st.id
        JOIN users u ON s.provider_id = u.id
        WHERE s.active = true
      `;
      
      const params = [];
      
      if (type) {
        params.push(type);
        query += ` AND st.id = $${params.length}`;
      }
      
      if (search) {
        params.push(`%${search}%`);
        query += ` AND (s.name ILIKE $${params.length} OR s.description ILIKE $${params.length})`;
      }
      
      if (city) {
        params.push(city);
        query += ` AND u.city ILIKE $${params.length}`;
      }
      
      if (state) {
        params.push(state);
        query += ` AND u.state = $${params.length}`;
      }
      
      query += ' ORDER BY s.created_at DESC';
      
      const result = await pool.query(query, params);
      
      return reply.send({ services: result.rows });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get service details (public)
  fastify.get('/services/:id', async (request, reply) => {
    try {
      const { id } = request.params;
      
      const result = await pool.query(
        `SELECT s.*, st.name as service_type_name, st.icon as service_type_icon,
         u.name as provider_name, u.email as provider_email, u.phone as provider_phone, 
         u.city, u.state,
         (SELECT json_agg(sv.*) FROM service_variations sv WHERE sv.service_id = s.id AND sv.active = true) as variations,
         (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.provider_id = s.provider_id) as avg_rating,
         (SELECT COUNT(*) FROM reviews r WHERE r.provider_id = s.provider_id) as review_count
         FROM services s
         JOIN service_types st ON s.service_type_id = st.id
         JOIN users u ON s.provider_id = u.id
         WHERE s.id = $1 AND s.active = true`,
        [id]
      );
      
      if (result.rows.length === 0) {
        return reply.code(404).send({ error: 'Service not found' });
      }
      
      return reply.send({ service: result.rows[0] });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });
}
