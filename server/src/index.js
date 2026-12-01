import 'dotenv/config';
import app from './app.js';
import { initializeGroqProvider, resolveGroqModel } from './services/groq.adapter.js';
import { isPreviewMode } from './config/previewDb.js';

if (isPreviewMode()) {
  const { seedPreview } = await import('./config/previewSeed.js');
  await seedPreview();
}

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

const groqEnabled = initializeGroqProvider(process.env);
if (groqEnabled) {
  console.log(`MoneyVerse AI Mentor registered with Groq (${resolveGroqModel(process.env)})`);
} else {
  console.log('MoneyVerse AI Mentor running in unconfigured fallback mode (GROQ_API_KEY not set)');
}

const server = app.listen(PORT, HOST, () => {
  console.log(
    `MoneyVerse server listening on http://${HOST}:${PORT} (env=${process.env.NODE_ENV || 'development'})`,
  );
});

function shutdown(signal) {
  console.log(`Received ${signal}; shutting down MoneyVerse server gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
