const base = {
  dialect: 'mariadb',
  host: process.env.TEST_DB_HOST,
  port: Number(process.env.TEST_DB_PORT),
  database: process.env.TEST_DB_NAME,
  username: process.env.TEST_DB_USER,
  password: process.env.TEST_DB_PASSWORD,
  logging: false,
};

export default {
  development: {
    ...base,
    timezone: '+09:00',
    pool: {max: 3, min: 0, acquire: 10000, idle: 3000, evict: 10000},
  },
  // Selected when NODE_ENV=test.
  test: {
    ...base,
    timezone: '+00:00',
  },
  // Same server with a wrong password, for the failed-connection case.
  badauth: {
    ...base,
    password: 'wrong-password',
    dialectOptions: {connectTimeout: 5000},
  },
};
