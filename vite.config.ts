import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import vercel from './vercel.json' with { type: 'json' };

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * O robô do WhatsApp não executa JavaScript, então as informações da prévia
 * do link precisam estar prontas no HTML gerado pelo build.
 */
function openGraph(env: Record<string, string>): Plugin {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const siteUrl = (env.VITE_SITE_URL || (vercelHost ? `https://${vercelHost}` : '')).replace(/\/$/, '');
  const values: Record<string, string> = {
    '%OG_TITLE%': env.VITE_OG_TITLE || 'Chá de casa nova',
    '%OG_DESCRIPTION%':
      env.VITE_OG_DESCRIPTION || 'Escolha um presente da lista e deixe seu nome. É rápido e não precisa de cadastro.',
    '%SITE_URL%': siteUrl,
  };
  return {
    name: 'open-graph',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        Object.entries(values).reduce((out, [key, value]) => out.replaceAll(key, escapeHtml(value)), html),
    },
  };
}

/** Aplica no preview os cabeçalhos da Vercel, para os testes E2E exercitarem a mesma CSP. */
function previewHeaders(): Record<string, string> {
  const headers = Object.fromEntries((vercel.headers[0]?.headers ?? []).map((h) => [h.key, h.value]));
  const csp = headers['Content-Security-Policy'] ?? '';
  return {
    ...headers,
    'Content-Security-Policy': csp.replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:8080 http://127.0.0.1:9099"),
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), openGraph(loadEnv(mode, process.cwd(), 'VITE_'))],
  build: {
    // A CSP não aceita fontes embutidas como data:, então todas viram arquivos.
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    // O Firestore muda pouco: em arquivo próprio, continua no cache entre deploys.
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'firestore', test: /@firebase[\\/](firestore|webchannel-wrapper)/ }] } },
    },
    chunkSizeWarningLimit: 600,
  },
  preview: { headers: previewHeaders() },
  test: {
    projects: [
      { extends: true, test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      {
        extends: true,
        test: { name: 'rules', include: ['tests/rules/**/*.test.ts'], fileParallelism: false, testTimeout: 20_000 },
      },
    ],
  },
}));
