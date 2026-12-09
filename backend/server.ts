import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { apiRouter } from './server/routes';
import { adminRouter } from './server/admin-routes';
import { purgeExpiredData } from './server/services/privacy-service';

dotenv.config();

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // Mount API routers
  app.use('/api', apiRouter);
  app.use('/api/admin', adminRouter);

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'SWMS API', time: new Date().toISOString() });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const PORT = parseInt(process.env.PORT || '3000', 10);
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    // Serve the built customer portal. Override with CUSTOMER_PORTAL_DIST if it is hosted elsewhere.
    const distPath = path.resolve(
      process.env.CUSTOMER_PORTAL_DIST || path.join(process.cwd(), '..', 'frontend', 'customer-portal', 'dist'),
    );
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      console.warn(`Customer portal build not found at ${distPath}; serving API only.`);
    }
  }

  // Storage limitation (DPDP): clear expired login codes, doorstep PINs and old notifications now and hourly.
  purgeExpiredData();
  setInterval(() => purgeExpiredData(), 60 * 60 * 1000).unref();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 SWMS API running on http://0.0.0.0:${PORT}`);
    console.log(`🌿 Environment: ${isProduction ? 'production' : 'development'}`);
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('Fatal error starting SWMS server:', err);
    process.exit(1);
  });
}
