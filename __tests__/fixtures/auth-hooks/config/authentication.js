import {setTimeout as sleep} from 'node:timers/promises';

const users = [
  {id: 'u-1', username: 'bob', password: 'bob-pass', name: 'Bob'},
];

let subscribeCount = 0;

export default {
  enabled: true,
  session_store: 'memory',
  cookie_name: 'sweet.auth-hooks.sid',
  cookie_secure: false,
  success_redirect: '/home',
  // The function form; req.originalUrl is used because req.path is relative
  // to the mount point when called from inside a route file.
  failure_redirect: (req, res) => req.originalUrl.startsWith('/admin') ? '/admin/signin?reason=auth' : '/signin?reason=auth',
  authenticate_user: async (username, password, req) => {
    await sleep(5);
    return users.find(user => user.username === username && user.password === password) || null;
  },
  subscribe_user: async id => {
    await sleep(5);
    const user = users.find(user => user.id === id);
    return {id: user.id, name: user.name, subscribeCount: ++subscribeCount};
  },
  allow_unauthenticated: ['/open'],
};
