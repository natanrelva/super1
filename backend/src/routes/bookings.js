import { z } from 'zod';
import pool from '../database/connection.js';
import redisClient from '../utils/redis.js';

const createBookingSchema = z.object({
  service_variation_id: z.number().int().positive(),
  booking_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
});

export default async function bookingsRoutes(fastify) {
  // Get available slots for a service variation
  fastify.get('/services/:serviceId/available-slots', async (request, reply) => {
    try {
      const { serviceId } = request.params;
      const { variation_id, date } = request.query;
      
      if (!variation_id || !date) {
        return reply.code(400).send({ error: 'variation_id and date are required' });
      }
      
      // Check cache first
      const cacheKey = `slots:${serviceId}:${variation_id}:${date}`;
      const cached = await redisClient.get(cacheKey);
      
      if (cached) {
        return reply.send(JSON.parse(cached));
      }
      
      // Get service and variation info
      const variationResult = await pool.query(
        `SELECT sv.*, s.provider_id 
         FROM service_variations sv
         JOIN services s ON sv.service_id = s.id
         WHERE sv.id = $1 AND s.id = $2`,
        [variation_id, serviceId]
      );
      
      if (variationResult.rows.length === 0) {
        return reply.code(404).send({ error: 'Service variation not found' });
      }
      
      const variation = variationResult.rows[0];
      const providerId = variation.provider_id;
      const durationMinutes = variation.duration_minutes;
      
      // Get day of week from date
      const bookingDate = new Date(date + 'T00:00:00');
      const dayOfWeek = bookingDate.getDay();
      
      // Get provider availabilities for that day
      const availResult = await pool.query(
        `SELECT start_time, end_time 
         FROM availabilities 
         WHERE provider_id = $1 AND day_of_week = $2`,
        [providerId, dayOfWeek]
      );
      
      if (availResult.rows.length === 0) {
        const response = { slots: [] };
        await redisClient.setEx(cacheKey, 300, JSON.stringify(response)); // Cache for 5 min
        return reply.send(response);
      }
      
      // Get existing bookings for that date
      const bookingsResult = await pool.query(
        `SELECT start_time, end_time 
         FROM bookings 
         WHERE provider_id = $1 AND booking_date = $2 AND status = 'confirmed'`,
        [providerId, date]
      );
      
      const bookedSlots = bookingsResult.rows.map(b => ({
        start: b.start_time,
        end: b.end_time
      }));
      
      // Generate available slots
      const slots = [];
      
      for (const avail of availResult.rows) {
        const startTime = avail.start_time;
        const endTime = avail.end_time;
        
        let currentTime = startTime;
        
        while (currentTime < endTime) {
          const slotEnd = addMinutes(currentTime, durationMinutes);
          
          if (slotEnd <= endTime) {
            // Check if slot overlaps with any booking
            const isAvailable = !bookedSlots.some(booked => 
              (currentTime >= booked.start && currentTime < booked.end) ||
              (slotEnd > booked.start && slotEnd <= booked.end) ||
              (currentTime <= booked.start && slotEnd >= booked.end)
            );
            
            if (isAvailable) {
              slots.push({
                start_time: currentTime,
                end_time: slotEnd
              });
            }
          }
          
          currentTime = addMinutes(currentTime, 30); // 30 min intervals
        }
      }
      
      const response = { slots };
      await redisClient.setEx(cacheKey, 300, JSON.stringify(response)); // Cache for 5 min
      
      return reply.send(response);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Create booking
  fastify.post('/bookings', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const data = createBookingSchema.parse(request.body);
      
      // Get variation and service info
      const variationResult = await pool.query(
        `SELECT sv.*, s.provider_id, s.id as service_id
         FROM service_variations sv
         JOIN services s ON sv.service_id = s.id
         WHERE sv.id = $1`,
        [data.service_variation_id]
      );
      
      if (variationResult.rows.length === 0) {
        return reply.code(404).send({ error: 'Service variation not found' });
      }
      
      const variation = variationResult.rows[0];
      const endTime = addMinutes(data.start_time, variation.duration_minutes);
      
      // Check for conflicts
      const conflictResult = await pool.query(
        `SELECT id FROM bookings 
         WHERE provider_id = $1 
         AND booking_date = $2 
         AND status = 'confirmed'
         AND (
           (start_time <= $3 AND end_time > $3) OR
           (start_time < $4 AND end_time >= $4) OR
           (start_time >= $3 AND end_time <= $4)
         )`,
        [variation.provider_id, data.booking_date, data.start_time, endTime]
      );
      
      if (conflictResult.rows.length > 0) {
        return reply.code(409).send({ error: 'Time slot not available' });
      }
      
      // Create booking
      const result = await pool.query(
        `INSERT INTO bookings 
         (client_id, provider_id, service_id, service_variation_id, booking_date, start_time, end_time, total_price, status) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'confirmed') 
         RETURNING *`,
        [
          request.user.id,
          variation.provider_id,
          variation.service_id,
          data.service_variation_id,
          data.booking_date,
          data.start_time,
          endTime,
          variation.price
        ]
      );
      
      // Invalidate cache
      const cacheKey = `slots:${variation.service_id}:${data.service_variation_id}:${data.booking_date}`;
      await redisClient.del(cacheKey);
      
      return reply.code(201).send({ booking: result.rows[0] });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.errors });
      }
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get client bookings
  fastify.get('/client/bookings', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const result = await pool.query(
        `SELECT b.*, 
         s.name as service_name,
         sv.name as variation_name,
         u.name as provider_name, u.phone as provider_phone
         FROM bookings b
         JOIN services s ON b.service_id = s.id
         JOIN service_variations sv ON b.service_variation_id = sv.id
         JOIN users u ON b.provider_id = u.id
         WHERE b.client_id = $1
         ORDER BY b.booking_date DESC, b.start_time DESC`,
        [request.user.id]
      );
      
      return reply.send({ bookings: result.rows });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get provider bookings
  fastify.get('/provider/bookings', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const result = await pool.query(
        `SELECT b.*, 
         s.name as service_name,
         sv.name as variation_name,
         u.name as client_name, u.phone as client_phone, u.email as client_email
         FROM bookings b
         JOIN services s ON b.service_id = s.id
         JOIN service_variations sv ON b.service_variation_id = sv.id
         JOIN users u ON b.client_id = u.id
         WHERE b.provider_id = $1
         ORDER BY b.booking_date DESC, b.start_time DESC`,
        [request.user.id]
      );
      
      return reply.send({ bookings: result.rows });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Cancel booking
  fastify.put('/bookings/:id/cancel', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      
      // Check if user is provider or client of this booking
      const result = await pool.query(
        `UPDATE bookings 
         SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND (provider_id = $2 OR client_id = $2) AND status = 'confirmed'
         RETURNING *`,
        [id, request.user.id]
      );
      
      if (result.rows.length === 0) {
        return reply.code(404).send({ error: 'Booking not found or already cancelled' });
      }
      
      // Invalidate cache
      const booking = result.rows[0];
      const cacheKey = `slots:${booking.service_id}:${booking.service_variation_id}:${booking.booking_date}`;
      await redisClient.del(cacheKey);
      
      return reply.send({ booking: result.rows[0] });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });
}

// Helper function to add minutes to time string
function addMinutes(timeStr, minutes) {
  const [hours, mins] = timeStr.split(':').map(Number);
  const totalMinutes = hours * 60 + mins + minutes;
  const newHours = Math.floor(totalMinutes / 60) % 24;
  const newMins = totalMinutes % 60;
  return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
}
