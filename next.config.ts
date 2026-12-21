import type { NextConfig } from 'next';

const config: NextConfig = {
  devIndicators: false,
  outputFileTracingIncludes: { '/api/chat': ['./data/wiki-index.json.gz'] },
};

export default config;
