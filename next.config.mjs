/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fully client-side app: no server secrets, no image loaders, no custom webpack.
  // The optional LLM engine is called directly from the browser with a
  // user-provided key stored in localStorage (see lib/llm.js).
};

export default nextConfig;
