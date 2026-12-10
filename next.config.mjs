/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fully client-side app: no server secrets, no image loaders, no custom webpack.
  // The optional LLM engine is called directly from the browser with a
  // user-provided key stored in localStorage (see lib/llm.js).
  // Self-contained server output for container-style hosting (ZCode Sites,
  // Docker, ...). Vercel ignores this and runs its own build — harmless there.
  output: "standalone",
};

export default nextConfig;
