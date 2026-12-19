const isExport = process.env.EXPORT === "1";
export default {
  poweredByHeader: false,
  ...(isExport ? { output: "export" } : {
    async headers() {
      return [{ source: "/(.*)", headers: [
        { key: "X-Frame-Options", value: "DENY" }, { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] }];
    },
  }),
};
