// Точка входа для Passenger (cPanel → Setup Node.js App → Application startup file: app.cjs).
// Passenger запускает CommonJS-файл, а сервер написан как ES-модуль.
import('./app.mjs').catch((error) => { console.error('SOFIZAR_START', error); process.exit(1); });
