import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 개발 서버를 127.0.0.1 주소로 열어도 화면 스크립트가 붙게 한다(개발할 때만 쓰는 설정)
  allowedDevOrigins: ["127.0.0.1"],
  // 매니저가 점검 화면(캡처)을 올릴 수 있게 한 번에 보낼 수 있는 크기를 늘린다(파일은 3MB까지 받는다)
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
