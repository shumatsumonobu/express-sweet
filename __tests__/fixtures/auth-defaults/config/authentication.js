// Only the required options; everything else falls back to the defaults.
const users = [{id: 7, username: 'carol', password: 'carol-pass'}];

export default {
  enabled: true,
  authenticate_user: async (username, password) =>
    users.find(user => user.username === username && user.password === password) || null,
  subscribe_user: async id => users.find(user => user.id === id),
};
