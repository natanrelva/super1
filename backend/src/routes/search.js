import { searchServices, autocompleteServices, getFacets } from '../services/searchService.js';
import pool from '../database/connection.js';

export default async function searchRoutes(fastify) {
  // Search services using Elasticsearch
  fastify.get('/search', async (request, reply) => {
    try {
      const { q, type, city, state } = request.query;
      
      const filters = {};
      if (type) filters.service_type = type;
      if (city) filters.city = city;
      if (state) filters.state = state;
      
      const results = await searchServices(q, filters);
      
      // Get full service details from database
      if (results.length > 0) {
        const ids = results.map(r => r.id);
        
        const dbResult = await pool.query(
          `SELECT s.*, st.name as service_type_name, st.icon as service_type_icon,
           u.name as provider_name, u.city, u.state,
           (SELECT json_agg(sv.*) FROM service_variations sv WHERE sv.service_id = s.id AND sv.active = true) as variations,
           (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.provider_id = s.provider_id) as avg_rating,
           (SELECT COUNT(*) FROM reviews r WHERE r.provider_id = s.provider_id) as review_count
           FROM services s
           JOIN service_types st ON s.service_type_id = st.id
           JOIN users u ON s.provider_id = u.id
           WHERE s.id = ANY($1) AND s.active = true`,
          [ids]
        );
        
        return reply.send({ services: dbResult.rows });
      }
      
      return reply.send({ services: [] });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Autocomplete endpoint
  fastify.get('/autocomplete', async (request, reply) => {
    try {
      const { q } = request.query;
      
      if (!q || q.length < 2) {
        return reply.send({ suggestions: [] });
      }
      
      const suggestions = await autocompleteServices(q);
      
      return reply.send({ suggestions });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  // Facets endpoint
  fastify.get('/facets', async (request, reply) => {
    try {
      const { q, type, city, state } = request.query;
      
      const filters = {};
      if (type) filters.service_type = type;
      if (city) filters.city = city;
      if (state) filters.state = state;
      
      const facets = await getFacets(q, filters);
      
      return reply.send({ facets });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });
}
