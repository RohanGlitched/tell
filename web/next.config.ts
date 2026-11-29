// Copyright (C) 2026 Rohan Borade
// SPDX-License-Identifier: Apache-2.0

import path from 'node:path';
import type { NextConfig } from 'next';

// compact-runtime 0.21 runs on @midnightntwrk/onchain-runtime-v4 (the new npm scope, no hyphen).
const WASM = ['./node_modules/@midnight-ntwrk/**/*.wasm', '../node_modules/@midnight-ntwrk/**/*.wasm', './node_modules/@midnightntwrk/**/*.wasm', '../node_modules/@midnightntwrk/**/*.wasm'];

const config: NextConfig = {
  outputFileTracingRoot: __dirname,
  outputFileTracingIncludes: { '/api/scan': ['./bin/**/*'], '/api/badge/**': ['./bin/**/*'], '/api/live': WASM, '/api/desk': WASM },
  // Midnight's runtimes load .wasm files next to their JS: keep them as real node_modules.
  serverExternalPackages: [
    'tar',
    '@midnight-ntwrk/compact-runtime',
    '@midnightntwrk/onchain-runtime-v4',
  ],
  webpack: (cfg) => {
    cfg.resolve.extensionAlias = { '.js': ['.ts', '.tsx', '.js'] };
    cfg.resolve.alias = { ...(cfg.resolve.alias ?? {}), '@tell/engine': path.join(__dirname, 'vendor/engine/index.ts') };
    return cfg;
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};
export default config;
