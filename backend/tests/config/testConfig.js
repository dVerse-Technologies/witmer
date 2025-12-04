require('dotenv').config({ path: '.env.test' });

module.exports = {
  database: {
    connectionString: process.env.DATABASE_URL_TEST || 
      `postgresql://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'murugan5'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'mindn_test_db'}`,
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'mindn_test_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'murugan5'
  },
  server: {
    port: process.env.PORT || 3002
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'test-secret-key-change-in-production-12345'
  }
};

