import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function seoVerificationPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'cobra-games-seo-verification',
    transformIndexHtml(html) {
      const googleToken = (
        env.VITE_GOOGLE_SITE_VERIFICATION ||
        env.GOOGLE_SITE_VERIFICATION ||
        ''
      ).trim();
      const bingToken = (
        env.VITE_BING_SITE_VERIFICATION ||
        env.BING_SITE_VERIFICATION ||
        ''
      ).trim();
      const customSiteUrl = (env.VITE_SITE_URL || env.SITE_URL || '')
        .trim()
        .replace(/\/+$/, '');

      let output = html;
      if (customSiteUrl && /^https?:\/\//i.test(customSiteUrl)) {
        output = output.replaceAll('https://cobra-games-jr.vercel.app', customSiteUrl);
      }

      const tags: string[] = [];
      if (googleToken && !output.includes('name="google-site-verification"')) {
        tags.push(`    <meta name="google-site-verification" content="${googleToken.replace(/"/g, '&quot;')}" />`);
      }
      if (bingToken && !output.includes('name="msvalidate.01"')) {
        tags.push(`    <meta name="msvalidate.01" content="${bingToken.replace(/"/g, '&quot;')}" />`);
      }

      if (tags.length > 0) {
        output = output.replace('</head>', `${tags.join('\n')}\n  </head>`);
      }
      return output;
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), tailwindcss(), seoVerificationPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      reportCompressedSize: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('firebase')) return 'firebase-vendor';
            if (id.includes('recharts') || id.includes('d3-')) return 'charts-vendor';
            if (id.includes('lucide-react') || id.includes('motion')) return 'ui-vendor';
            if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
              return 'react-vendor';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      proxy: {
        '/api/gstatic-models': {
          target: 'https://www.gstatic.com',
          changeOrigin: true,
          rewrite: (reqPath: string) =>
            reqPath.replace(/^\/api\/gstatic-models/, '/aistudio/starter-apps/desk-racer/models'),
        },
        '/assets/models': {
          target: 'https://www.gstatic.com',
          changeOrigin: true,
          rewrite: (reqPath: string) =>
            reqPath.replace(/^\/assets\/models/, '/aistudio/starter-apps/desk-racer/models'),
        },
        '/deskracer/assets/models': {
          target: 'https://www.gstatic.com',
          changeOrigin: true,
          rewrite: (reqPath: string) =>
            reqPath.replace(/^\/deskracer\/assets\/models/, '/aistudio/starter-apps/desk-racer/models'),
        },
      },
    },
  };
});
