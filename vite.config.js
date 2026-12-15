export default {
  build: { copyPublicDir: false },
  server: { proxy: { "/api": "http://127.0.0.1:4100" } },
};
