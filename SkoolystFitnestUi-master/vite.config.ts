import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { existsSync } from 'fs'
import { join } from 'path'

// Try to find SSL certificates in common locations
const sslPaths = [
  'E:/SSL-localhost',
  './ssl',
  './certs',
  process.env.SSL_CERT_PATH
].filter(Boolean);

let httpsConfig = undefined;

for (const sslPath of sslPaths) {
  if (!sslPath) continue;
  
  const keyPath = join(sslPath, 'private.key');
  const certPath = join(sslPath, 'certificate.crt');
  
  if (existsSync(keyPath) && existsSync(certPath)) {
    httpsConfig = {
      key: keyPath,
      cert: certPath
    };
    break;
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    https: httpsConfig,
    port: 3000
  },
  base: process.env.NODE_ENV === 'production' ? '/' : './',
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        // Force new file names on each build
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      }
    }
  }
})
