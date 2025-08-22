import express from 'express';
import cors from 'cors';
import { runtimeHandler } from './runtime';

const PORT = Number(process.env.PORT || 4500);

// Express app
const app = express();

// CORS - permissive for runtime unless configured otherwise
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
    allowedHeaders: ['*'],
    credentials: false
  })
);

// Body parser - keep raw string for matching "contains|exact" modes
app.use(express.text({ type: '*/*', limit: '2mb' }));

// Health
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Path-based addressing: /m/:mockId/* and /m/:mockId
app.all('/m/:mockId/*', runtimeHandler);
app.all('/m/:mockId', runtimeHandler);

// Host-based addressing: /* -> runtime handler derives mockId from Host header
app.all('/*', runtimeHandler);

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[mock_server] listening on :${PORT}`);
});