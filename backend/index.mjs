import { createApp } from './app.mjs';

const port = Number(process.env.PORT || 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT debe ser un puerto válido.');
const server = createApp({ apiKey: process.env.GROQ_API_KEY, model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b' });
server.on('error', () => { console.error('No se pudo iniciar el backend. Comprueba que el puerto esté disponible.'); process.exit(1); });
server.listen(port, '127.0.0.1', () => {
  console.log(`EasyTicket: http://127.0.0.1:${port}`);
  if (!process.env.GROQ_API_KEY?.trim()) console.log('Añade GROQ_API_KEY en backend/.env.local y reinicia el backend para habilitar la redacción.');
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
