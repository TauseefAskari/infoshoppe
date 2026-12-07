import app from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { expirePendingOrders } from './services/orderService.js';

async function startServer() {
  await connectDatabase();

  const reservationExpiryTimer = setInterval(() => {
    expirePendingOrders().catch((error) => {
      console.error('Failed to expire payment reservations:', error);
    });
  }, 60 * 1000);
  reservationExpiryTimer.unref();

  app.listen(env.PORT, () => {
    console.info(`API listening on port ${env.PORT}.`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start API server:', error);
  process.exitCode = 1;
});
