import path from 'path';
import { fileURLToPath } from 'url';
import createNextIntlPlugin from 'next-intl/plugin';
import { withSentryConfig } from '@sentry/nextjs';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

const withNextIntl = createNextIntlPlugin();

/** @type {import('next').NextConfig} */
const nextConfig = {
    env: {
        NEXT_PUBLIC_API_BASE: process.env.NEXT_PUBLIC_API_BASE,
        NEXT_PUBLIC_ASSET_BASE: process.env.NEXT_PUBLIC_ASSET_BASE,
        NEXT_PUBLIC_R2_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL,
    },
    outputFileTracingRoot: path.join(currentDir, '..', '..'),
    images: {
        // Disable Next.js image optimizer in dev/runtime-restricted envs
        // so the browser fetches remote images directly (avoids server egress)
        unoptimized: true,
        remotePatterns: [
          {
            protocol: 'https',
            hostname: 'nextuipro.nyc3.cdn.digitaloceanspaces.com',
            port: '',
            pathname: '/**',
          },
          {
            protocol: 'https',
            hostname: 'lh3.googleusercontent.com',
            port: '',
            pathname: '/**',
          },
          {
            protocol: "https",
            hostname: "replicate.com",
          },
          {
            protocol: "https",
            hostname: "replicate.delivery",
          },
        ],
      },

    // Proxy API and image requests to API Worker in development
    async rewrites() {
        const apiWorkerUrl = process.env.NEXT_PUBLIC_API_BASE || 'http://127.0.0.1:8788';
        return [
            {
                source: '/img/:path*',
                destination: `${apiWorkerUrl}/img/:path*`,
            },
            // Proxy all /api/* EXCEPT /api/jobs/* to api-worker
            // /api/jobs/* is handled by Next.js API routes
            {
                source: '/api/checkout/:path*',
                destination: `${apiWorkerUrl}/api/checkout/:path*`,
            },
            {
                source: '/api/webhook/:path*',
                destination: `${apiWorkerUrl}/api/webhook/:path*`,
            },
            {
                source: '/api/prompt/:path*',
                destination: `${apiWorkerUrl}/api/prompt/:path*`,
            },
            {
                source: '/api/translate/:path*',
                destination: `${apiWorkerUrl}/api/translate/:path*`,
            },
        ];
    },

};

// Sentry configuration options
const sentryWebpackPluginOptions = {
  // Additional config options for the Sentry Webpack plugin. Keep in mind that
  // the following options are set automatically, and overriding them is not
  // recommended:
  //   release, url, org, project, authToken, configFile, stripPrefix,
  //   urlPrefix, include, ignore

  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/
};

// Make sure adding Sentry options is the last code to run before exporting
export default withSentryConfig(
  withNextIntl(nextConfig),
  sentryWebpackPluginOptions
);
