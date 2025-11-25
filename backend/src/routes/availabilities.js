import { z } from 'zod';
import pool from '../database/connection.js';
import { requireRole } from '../middleware/auth.js';

const createAvailabilitySchema = z.object({
  day_of_week: z.number().int().min(0).max(6),
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  end_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
});

export default async function availabilitiesRoutes(fastify) {
  // Get provider's availabilities
  fastify.get('/provider/availabilities', {
    onRequest: [requireRole('provider')]
  }, async (request, reply) => {
    try {
      const result = await pool.query(
        `SELECT * FROM availabilities 
         WHERE provider_id = $1 
         ORDER BY day_of_week, start_time`,
        [request.user.id]
      );
      
      return reply.send({ availabilities: result.rows });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Create availability
  fastify.post('/provider/availabilities', {
    onRequest: [requireRole('provider')]
  }, async (request, reply) => {
    try {
      const data = createAvailabilitySchema.parse(request.body);
      
      // Validate time range
      if (data.start_time >= data.end_time) {
        return reply.code(400).send({ error: 'End time must be after start time' });
      }
      
      const result = await pool.query(
        `INSERT INTO availabilities (provider_id, day_of_week, start_time, end_time) 
         VALUES ($1, $2, $3, $4) 
         ON CONFLICT (provider_id, day_of_week, start_time, end_time) DO NOTHING
         RETURNING *`,
        [request.user.id, data.day_of_week, data.start_time, data.end_time]
      );
      
      if (result.rows.length === 0) {
        return reply.code(409).send({ error: 'Availability already exists' });
      }
      
      return reply.code(201).send({ availability: result.rows[0] });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.errors });
      }
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Delete availability
  fastify.delete('/provider/availabilities/:id', {
    onRequest: [requireRole('provider')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      
      const result = await pool.query(
        'DELETE FROM availabilities WHERE id = $1 AND provider_id = $2 RETURNING id',
        [id, request.user.id]
      );
      
      if (result.rows.length === 0) {
        return reply.code(404).send({ error: 'Availability not found' });
      }
      
      return reply.send({ message: 'Availability deleted successfully' });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get provider availabilities (public - for booking)
  fastify.get('/providers/:providerId/availabilities', async (request, reply) => {
    try {
      const { providerId } = request.params;
      
      const result = await pool.query(
        `SELECT * FROM availabilities 
         WHERE provider_id = $1 
         ORDER BY day_of_week, start_time`,
        [providerId]
      );
      
      return reply.send({ availabilities: result.rows });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });
}
