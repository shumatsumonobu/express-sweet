export default {
  development: {
    username: 'dev_user',
    password: 'dev_password',
    database: 'app_dev',
    host: 'dev-db',
    dialect: 'mysql',
  },
  test: {
    username: 'test_user',
    password: 'test_password',
    database: 'app_test',
    host: 'test-db',
    port: 3307,
    dialect: 'mariadb',
    logging: false,
  },
  production: {
    username: 'prod_user',
    password: 'prod_password',
    database: 'app_prod',
    host: 'prod-db',
    dialect: 'postgres',
    pool: {max: 20, min: 5},
  },
  sqlite: {
    dialect: 'sqlite',
    storage: ':memory:',
  },
};
