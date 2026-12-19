const users = [{id: 42, username: 'dave', password: 'dave-pass', name: 'Dave'}];

export default {
  enabled: true,
  session_store: 'redis',
  redis_host: process.env.TEST_REDIS_URL,
  // A name of its own, so these sessions are easy to tell apart from anything else in the shared Redis.
  cookie_name: 'sweet.auth-redis.sid',
  cookie_secure: false,
  success_redirect: '/dashboard',
  authenticate_user: async (username, password) =>
    users.find(user => user.username === username && user.password === password) || null,
  subscribe_user: async id => {
    const {password, ...user} = users.find(user => user.id === id);
    return user;
  },
  allow_unauthenticated: ['/nothing'],
  // Short, so keys left behind by a failed run expire on their own.
  expiration: 60000,
};
