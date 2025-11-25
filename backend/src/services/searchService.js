import esClient from '../utils/elasticsearch.js';
import pool from '../database/connection.js';

const INDEX_NAME = 'services';

export async function initializeIndex() {
  try {
    const exists = await esClient.indices.exists({ index: INDEX_NAME });
    
    if (!exists) {
      await esClient.indices.create({
        index: INDEX_NAME,
        body: {
          mappings: {
            properties: {
              id: { type: 'integer' },
              name: { type: 'text', analyzer: 'standard' },
              description: { type: 'text', analyzer: 'standard' },
              service_type_name: { type: 'keyword' },
              provider_name: { type: 'text' },
              city: { type: 'keyword' },
              state: { type: 'keyword' },
              active: { type: 'boolean' }
            }
          }
        }
      });
      console.log('✅ Elasticsearch index created');
    }
  } catch (error) {
    console.error('❌ Error creating Elasticsearch index:', error);
  }
}

export async function indexService(serviceId) {
  try {
    const result = await pool.query(
      `SELECT s.id, s.name, s.description, s.active,
       st.name as service_type_name,
       u.name as provider_name, u.city, u.state
       FROM services s
       JOIN service_types st ON s.service_type_id = st.id
       JOIN users u ON s.provider_id = u.id
       WHERE s.id = $1`,
      [serviceId]
    );
    
    if (result.rows.length > 0) {
      const service = result.rows[0];
      
      await esClient.index({
        index: INDEX_NAME,
        id: service.id.toString(),
        document: service
      });
      
      console.log(`✅ Service ${serviceId} indexed in Elasticsearch`);
    }
  } catch (error) {
    console.error('❌ Error indexing service:', error);
  }
}

export async function indexAllServices() {
  try {
    const result = await pool.query(
      `SELECT s.id, s.name, s.description, s.active,
       st.name as service_type_name,
       u.name as provider_name, u.city, u.state
       FROM services s
       JOIN service_types st ON s.service_type_id = st.id
       JOIN users u ON s.provider_id = u.id`
    );
    
    if (result.rows.length > 0) {
      const operations = result.rows.flatMap(service => [
        { index: { _index: INDEX_NAME, _id: service.id.toString() } },
        service
      ]);
      
      await esClient.bulk({ operations });
      console.log(`✅ ${result.rows.length} services indexed in Elasticsearch`);
    }
  } catch (error) {
    console.error('❌ Error indexing all services:', error);
  }
}

export async function searchServices(query, filters = {}) {
  try {
    const must = [];
    const filter = [{ term: { active: true } }];
    
    if (query) {
      must.push({
        multi_match: {
          query,
          fields: ['name^2', 'description', 'provider_name'],
          fuzziness: 'AUTO'
        }
      });
    }
    
    if (filters.service_type) {
      filter.push({ term: { service_type_name: filters.service_type } });
    }
    
    if (filters.city) {
      filter.push({ term: { city: filters.city } });
    }
    
    if (filters.state) {
      filter.push({ term: { state: filters.state } });
    }
    
    const searchQuery = {
      index: INDEX_NAME,
      body: {
        query: {
          bool: {
            must: must.length > 0 ? must : [{ match_all: {} }],
            filter
          }
        },
        size: 50
      }
    };
    
    const response = await esClient.search(searchQuery);
    
    return response.hits.hits.map(hit => ({
      ...hit._source,
      score: hit._score
    }));
  } catch (error) {
    console.error('❌ Error searching services:', error);
    return [];
  }
}
