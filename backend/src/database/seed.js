import bcrypt from 'bcrypt';
import pool from './connection.js';

async function seed() {
  try {
    console.log('🌱 Seeding database...');

    // Service Types
    const serviceTypes = [
      { name: 'Limpeza', description: 'Serviços de limpeza e diarista', icon: '🧹' },
      { name: 'Beleza', description: 'Manicure, pedicure, cabelo', icon: '💅' },
      { name: 'Construção', description: 'Pedreiro, pintor, eletricista', icon: '🔨' },
      { name: 'Elétrica', description: 'Instalações e reparos elétricos', icon: '⚡' },
      { name: 'Hidráulica', description: 'Encanamento e reparos', icon: '🔧' },
      { name: 'Jardinagem', description: 'Cuidados com jardim e plantas', icon: '🌱' }
    ];

    console.log('Creating service types...');
    for (const type of serviceTypes) {
      await pool.query(
        'INSERT INTO service_types (name, description, icon) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [type.name, type.description, type.icon]
      );
    }

    // Create providers
    const password = await bcrypt.hash('123456', 10);
    
    const providers = [
      { name: 'Maria Silva', email: 'maria@example.com', city: 'São Paulo', state: 'SP' },
      { name: 'João Santos', email: 'joao@example.com', city: 'Rio de Janeiro', state: 'RJ' },
      { name: 'Ana Costa', email: 'ana@example.com', city: 'Belo Horizonte', state: 'MG' }
    ];

    console.log('Creating providers...');
    const providerIds = [];
    for (const provider of providers) {
      const result = await pool.query(
        `INSERT INTO users (name, email, password, role, city, state) 
         VALUES ($1, $2, $3, 'provider', $4, $5) 
         ON CONFLICT (email) DO NOTHING
         RETURNING id`,
        [provider.name, provider.email, password, provider.city, provider.state]
      );
      if (result.rows.length > 0) {
        providerIds.push(result.rows[0].id);
      }
    }

    // Create a client
    console.log('Creating client...');
    await pool.query(
      `INSERT INTO users (name, email, password, role, city, state) 
       VALUES ($1, $2, $3, 'client', $4, $5) 
       ON CONFLICT (email) DO NOTHING`,
      ['Cliente Teste', 'cliente@example.com', password, 'São Paulo', 'SP']
    );

    // Get service type IDs
    const typesResult = await pool.query('SELECT id, name FROM service_types');
    const typeMap = {};
    typesResult.rows.forEach(row => {
      typeMap[row.name] = row.id;
    });

    // Create services for each provider
    if (providerIds.length > 0) {
      console.log('Creating services...');
      
      // Maria - Manicure
      const mariaService = await pool.query(
        `INSERT INTO services (provider_id, service_type_id, name, description, photos) 
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [
          providerIds[0],
          typeMap['Beleza'],
          'Manicure Profissional',
          'Serviço de manicure excelente, profissional com 20 anos de experiência.',
          ['/images/manicure1.jpg']
        ]
      );

      await pool.query(
        `INSERT INTO service_variations (service_id, name, price, duration_minutes) 
         VALUES ($1, $2, $3, $4), ($1, $5, $6, $7), ($1, $8, $9, $10), ($1, $11, $12, $13)`,
        [
          mariaService.rows[0].id,
          'Pé', 20.00, 30,
          'Pé com pintura', 30.00, 60,
          'Mãos', 25.50, 30,
          'Mãos com pintura', 35.00, 60
        ]
      );

      // João - Pintura
      if (providerIds.length > 1) {
        const joaoService = await pool.query(
          `INSERT INTO services (provider_id, service_type_id, name, description, photos) 
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [
            providerIds[1],
            typeMap['Construção'],
            'Pintura Residencial',
            'Pintura de casas e apartamentos com qualidade e garantia.',
            ['/images/pintura1.jpg']
          ]
        );

        await pool.query(
          `INSERT INTO service_variations (service_id, name, price, duration_minutes) 
           VALUES ($1, $2, $3, $4), ($1, $5, $6, $7)`,
          [
            joaoService.rows[0].id,
            'Quarto (até 15m²)', 350.00, 480,
            'Sala (até 25m²)', 550.00, 720
          ]
        );
      }

      // Ana - Limpeza
      if (providerIds.length > 2) {
        const anaService = await pool.query(
          `INSERT INTO services (provider_id, service_type_id, name, description, photos) 
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [
            providerIds[2],
            typeMap['Limpeza'],
            'Diarista Profissional',
            'Limpeza completa de residências e escritórios.',
            ['/images/limpeza1.jpg']
          ]
        );

        await pool.query(
          `INSERT INTO service_variations (service_id, name, price, duration_minutes) 
           VALUES ($1, $2, $3, $4), ($1, $5, $6, $7)`,
          [
            anaService.rows[0].id,
            'Limpeza básica (4h)', 120.00, 240,
            'Limpeza completa (8h)', 220.00, 480
          ]
        );
      }

      // Create availabilities for providers
      console.log('Creating availabilities...');
      for (const providerId of providerIds) {
        // Monday to Friday, 8am to 6pm
        for (let day = 1; day <= 5; day++) {
          await pool.query(
            `INSERT INTO availabilities (provider_id, day_of_week, start_time, end_time) 
             VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
            [providerId, day, '08:00', '18:00']
          );
        }
      }
    }

    console.log('✅ Seed completed successfully!');
    console.log('\n📝 Test credentials:');
    console.log('Provider: maria@example.com / 123456');
    console.log('Client: cliente@example.com / 123456');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

seed();
