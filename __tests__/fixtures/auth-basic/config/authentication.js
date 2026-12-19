// Users live in memory. Each hook call is recorded on globalThis so tests can
// check what the hooks received.
const users = [
  {id: 1, email: 'alice@example.com', password: 'alice-pass', name: 'Alice'},
  {id: 0, email: 'zero@example.com', password: 'zero-pass', name: 'Zero'},
];

globalThis.authCalls = {authenticate: [], subscribe: []};

export default {
  enabled: true,
  session_store: 'memory',
  cookie_name: 'sweet.auth-basic.sid',
  cookie_secure: false,
  cookie_httpOnly: true,
  username: 'email',
  password: 'password',
  success_redirect: '/dashboard',
  failure_redirect: '/login',
  // Synchronous hooks: the documented form is async, but plain return values must work too.
  authenticate_user: (username, password, req) => {
    globalThis.authCalls.authenticate.push({username, password, hasRequest: typeof req?.get === 'function'});
    return users.find(user => user.email === username && user.password === password) || null;
  },
  subscribe_user: id => {
    globalThis.authCalls.subscribe.push(id);
    const user = users.find(user => user.id === id);
    return user ? {id: user.id, email: user.email, name: user.name} : null;
  },
  allow_unauthenticated: ['/public', /^\/health$/, '/api/login'],
  expiration: 3600000,
};
