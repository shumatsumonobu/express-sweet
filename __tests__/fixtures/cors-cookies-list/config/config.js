export default {
  cors_enabled: true,
  // The g flag makes RegExp.test() stateful; the middleware must still match every time.
  cors_allow_cookies: ['https://app.example.com', /^https:\/\/[a-z]+\.example\.org$/g],
};
