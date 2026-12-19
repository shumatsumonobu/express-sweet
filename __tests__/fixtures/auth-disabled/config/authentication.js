globalThis.authHookCalls = 0;

export default {
  enabled: false,
  cookie_name: 'sweet.auth-disabled.sid',
  cookie_secure: false,
  authenticate_user: async () => {
    globalThis.authHookCalls++;
    return {id: 1};
  },
  subscribe_user: async () => {
    globalThis.authHookCalls++;
    return {id: 1};
  },
  allow_unauthenticated: ['/nothing'],
};
