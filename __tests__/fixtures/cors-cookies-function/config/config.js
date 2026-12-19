export default {
  cors_enabled: true,
  cors_allow_cookies: async origin => origin.endsWith('.example.net'),
};
