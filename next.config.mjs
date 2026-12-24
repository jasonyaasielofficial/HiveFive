const headers = [["X-Frame-Options","DENY"],["X-Content-Type-Options","nosniff"],["Referrer-Policy","strict-origin-when-cross-origin"]].map(([key, value]) => ({ key, value }));
export default { experimental: { serverActions: { bodySizeLimit: "4mb" } }, headers: async () => [{ source: "/:path*", headers }] };
