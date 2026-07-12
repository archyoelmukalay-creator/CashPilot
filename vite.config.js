import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true
  },
  server: {
    port: 5173,
    open: true,
    host: true // Exposes Vite on the local network so your phone can connect!
  },
  plugins: [
    {
      name: 'local-api-sync',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const dataPath = path.resolve(process.cwd(), 'data.json');

          if (req.url === '/api/data') {
            if (req.method === 'GET') {
              if (fs.existsSync(dataPath)) {
                const fileContent = fs.readFileSync(dataPath, 'utf-8');
                res.setHeader('Content-Type', 'application/json');
                res.end(fileContent);
              } else {
                res.statusCode = 404;
                res.end(JSON.stringify({ error: 'No data file found' }));
              }
            } else if (req.method === 'POST') {
              let body = '';
              req.on('data', chunk => { body += chunk; });
              req.on('end', () => {
                try {
                  fs.writeFileSync(dataPath, body, 'utf-8');
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ success: true }));
                } catch (err) {
                  res.statusCode = 500;
                  res.end(JSON.stringify({ error: 'Failed to write data file' }));
                }
              });
            }
          } else {
            next();
          }
        });
      }
    }
  ]
});
