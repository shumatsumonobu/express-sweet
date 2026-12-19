export default {
  rewrite_base_url: baseUrl => {
    globalThis.localsRewriteArgs = [...(globalThis.localsRewriteArgs || []), baseUrl];
    if (!baseUrl)
      return 'http://fallback.example.com';
    return `${baseUrl}/admin`;
  },
};
