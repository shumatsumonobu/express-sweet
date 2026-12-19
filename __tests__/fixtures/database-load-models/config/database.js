export default {
  development: {
    dialect: 'mariadb',
    host: process.env.TEST_DB_HOST,
    port: Number(process.env.TEST_DB_PORT),
    database: process.env.TEST_DB_NAME,
    username: process.env.TEST_DB_USER,
    password: process.env.TEST_DB_PASSWORD,
    logging: false,
  },
};
