import bcrypt from 'bcrypt';
import { z } from 'zod';
import pool from '../database/connection.js';

const registerSchema = z.object({
  name: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['provider', 'client']),
  phone: z.string().optional(),
  city: z.string().optional(),
  state: z.string().max(2).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

export default async function authRoutes(fastify) {
  // Register
  fastify.post('/auth/register', async (request, reply) => {
    try {
      const data = registerSchema.parse(request.body);
      
      // Check if user exists
      const existing = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [data.email]
      );
      
      if (existing.rows.length > 0) {
        return reply.code(400).send({ error: 'Email already registered' });
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(data.password, 10);
      
      // Create user
      const result = await pool.query(
        `INSERT INTO users (name, email, password, role, phone, city, state) 
         VALUES ($1, $2, $3, $4, $5, $6, $7) 
         RETURNING id, name, email, role, city, state, created_at`,
        [data.name, data.email, hashedPassword, data.role, data.phone, data.city, data.state]
      );
      
      const user = result.rows[0];
      
      // Generate JWT
      const token = fastify.jwt.sign({ 
        id: user.id, 
        email: user.email, 
        role: user.role 
      });
      
      return reply.send({ user, token });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.errors });
      }
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Login
  fastify.post('/auth/login', async (request, reply) => {
    try {
      const data = loginSchema.parse(request.body);
      
      // Find user
      const result = await pool.query(
        'SELECT id, name, email, password, role, city, state FROM users WHERE email = $1',
        [data.email]
      );
      
      if (result.rows.length === 0) {
        return reply.code(401).send({ error: 'Invalid credentials' });
      }
      
      const user = result.rows[0];
      
      // Verify password
      const validPassword = await bcrypt.compare(data.password, user.password);
      
      if (!validPassword) {
        return reply.code(401).send({ error: 'Invalid credentials' });
      }
      
      // Remove password from response
      delete user.password;
      
      // Generate JWT
      const token = fastify.jwt.sign({ 
        id: user.id, 
        email: user.email, 
        role: user.role 
      });
      
      return reply.send({ user, token });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.errors });
      }
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Get current user
  fastify.get('/auth/me', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const result = await pool.query(
        'SELECT id, name, email, role, phone, city, state, created_at FROM users WHERE id = $1',
        [request.user.id]
      );
      
      if (result.rows.length === 0) {
        return reply.code(404).send({ error: 'User not found' });
      }
      
      return reply.send({ user: result.rows[0] });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });
}
