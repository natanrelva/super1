import { z } from 'zod';
import pool from '../database/connection.js';
import { requireRole } from '../middleware/auth.js';

const createDiscountSchema = z.object({
  service_id: z.number().int().positive(),
  day_of_week: z.number().int().min(0).max(6),
  discount_percentage: z.number().min(1).max(100)
});

export default async function discountsRoutes(fastify) {
  // Create discount
  fastify.post('/discounts', {
    onRequest: [requireRole('provider')]
  }, async (request, reply) => {
    try {
      const data = createDiscountSchema.parse(request.body);
      
      // Verify service belongs to provider
      const serviceCheck = await pool.query(
        'SELECT id FROM services WHERE id = $1 AND provider_id = $2',
        [data.service_id, request.user.id]
      );
      
      if (serviceCheck.rows.length === 0) {
        return reply.code(404).send({ error: 'Service not found' });
      }
      
      const result = await pool.query(
        `INSERT INTO discounts (service_id, day_of_week, discount_percentage) 
         VALUES ($1, $2, $3) 
         ON CONFLICT (service_id, day_of_week) 
         DO UPDATE SET discount_percentage = $3, active = true
         RETURNING *`,
        [data.service_id, data.day_of_week, data.discount_percentage]
      );
      
      return reply.code(201).send({ discount: result.rows[0] });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.errors });
      }
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get discounts for a service
  fastify.get('/services/:serviceId/discounts', async (request, reply) => {
    try {
      const { serviceId } = request.params;
      
      const result = await pool.query(
        `SELECT * FROM discounts 
         WHERE service_id = $1 AND active = true
         ORDER BY day_of_week`,
        [serviceId]
      );
      
      return reply.send({ discounts: result.rows });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Delete discount
  fastify.delete('/discounts/:id', {
    onRequest: [requireRole('provider')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      
      const result = await pool.query(
        `DELETE FROM discounts d
         USING services s
         WHERE d.id = $1 AND d.service_id = s.id AND s.provider_id = $2
         RETURNING d.id`,
        [id, request.user.id]
      );
      
      if (result.rows.length === 0) {
        return reply.code(404).send({ error: 'Discount not found' });
      }
      
      return reply.send({ message: 'Discount deleted successfully' });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get discount for specific date
  fastify.get('/services/:serviceId/discount-for-date', async (request, reply) => {
    try {
      const { serviceId } = request.params;
      const { date } = request.query;
      
      if (!date) {
        return reply.code(400).send({ error: 'Date parameter is required' });
      }
      
      const dayOfWeek = new Date(date + 'T00:00:00').getDay();
      
      const result = await pool.query(
        `SELECT * FROM discounts 
         WHERE service_id = $1 AND day_of_week = $2 AND active = true`,
        [serviceId, dayOfWeek]
      );
      
      return reply.send({ 
        discount: result.rows.length > 0 ? result.rows[0] : null 
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });
}
