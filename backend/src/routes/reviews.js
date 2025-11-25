import { z } from 'zod';
import pool from '../database/connection.js';

const createReviewSchema = z.object({
  booking_id: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional()
});

export default async function reviewsRoutes(fastify) {
  // Create review
  fastify.post('/reviews', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const data = createReviewSchema.parse(request.body);
      
      // Verify booking exists and belongs to client
      const bookingResult = await pool.query(
        `SELECT b.*, s.provider_id 
         FROM bookings b
         JOIN services s ON b.service_id = s.id
         WHERE b.id = $1 AND b.client_id = $2 AND b.status = 'confirmed'`,
        [data.booking_id, request.user.id]
      );
      
      if (bookingResult.rows.length === 0) {
        return reply.code(404).send({ error: 'Booking not found or not eligible for review' });
      }
      
      const booking = bookingResult.rows[0];
      
      // Check if review already exists
      const existingReview = await pool.query(
        'SELECT id FROM reviews WHERE booking_id = $1',
        [data.booking_id]
      );
      
      if (existingReview.rows.length > 0) {
        return reply.code(409).send({ error: 'Review already exists for this booking' });
      }
      
      // Create review
      const result = await pool.query(
        `INSERT INTO reviews (booking_id, client_id, provider_id, rating, comment) 
         VALUES ($1, $2, $3, $4, $5) 
         RETURNING *`,
        [data.booking_id, request.user.id, booking.provider_id, data.rating, data.comment]
      );
      
      return reply.code(201).send({ review: result.rows[0] });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.errors });
      }
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get reviews for a provider
  fastify.get('/providers/:providerId/reviews', async (request, reply) => {
    try {
      const { providerId } = request.params;
      
      const result = await pool.query(
        `SELECT r.*, 
         u.name as client_name,
         b.booking_date,
         s.name as service_name
         FROM reviews r
         JOIN users u ON r.client_id = u.id
         JOIN bookings b ON r.booking_id = b.id
         JOIN services s ON b.service_id = s.id
         WHERE r.provider_id = $1
         ORDER BY r.created_at DESC`,
        [providerId]
      );
      
      // Calculate stats
      const stats = await pool.query(
        `SELECT 
         COUNT(*) as total_reviews,
         AVG(rating) as avg_rating,
         COUNT(CASE WHEN rating = 5 THEN 1 END) as five_stars,
         COUNT(CASE WHEN rating = 4 THEN 1 END) as four_stars,
         COUNT(CASE WHEN rating = 3 THEN 1 END) as three_stars,
         COUNT(CASE WHEN rating = 2 THEN 1 END) as two_stars,
         COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
         FROM reviews
         WHERE provider_id = $1`,
        [providerId]
      );
      
      return reply.send({ 
        reviews: result.rows,
        stats: stats.rows[0]
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get review for a specific booking
  fastify.get('/bookings/:bookingId/review', async (request, reply) => {
    try {
      const { bookingId } = request.params;
      
      const result = await pool.query(
        `SELECT r.*, u.name as client_name
         FROM reviews r
         JOIN users u ON r.client_id = u.id
         WHERE r.booking_id = $1`,
        [bookingId]
      );
      
      if (result.rows.length === 0) {
        return reply.code(404).send({ error: 'Review not found' });
      }
      
      return reply.send({ review: result.rows[0] });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });
}
