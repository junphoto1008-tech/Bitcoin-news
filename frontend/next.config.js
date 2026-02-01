/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
}

// MDX 옵션을 직렬화 가능한 형태로 분리
const rehypeHighlight = require('rehype-highlight')
const rehypeSlug = require('rehype-slug')

const mdxOptions = {
  rehypePlugins: [rehypeHighlight, rehypeSlug],
}

module.exports = nextConfig
