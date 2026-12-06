/**
 * server.js
 * Uygulamanın giriş noktası. Express uygulamasını (src/app.js) içe aktarır
 * ve belirtilen portta HTTP sunucusunu başlatır.
 */
const app = require('./src/app');

const PORT = Number(process.env.PORT) || 3000;

const server = app.listen(PORT, () => {
  console.log('==============================================');
  console.log('  MLOpsTrack API çalışıyor');
  console.log(`  Adres     : http://localhost:${PORT}`);
  console.log(`  Görevler  : http://localhost:${PORT}/tasks`);
  console.log(`  Raporlar  : http://localhost:${PORT}/reports/summary`);
  console.log('==============================================');
});

// Port kullanımdaysa anlaşılır bir hata mesajı göster
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`HATA: ${PORT} portu zaten kullanımda. Farklı bir port deneyin: PORT=4000 npm start`);
  } else {
    console.error('Sunucu başlatılamadı:', err);
  }
  process.exit(1);
});

// Ctrl+C ile sunucuyu düzgün şekilde kapat
process.on('SIGINT', () => {
  console.log('\nSunucu kapatılıyor...');
  server.close(() => process.exit(0));
});

// Yakalanmamış Promise hatalarını logla (uygulamanın sessizce çökmesini engeller)
process.on('unhandledRejection', (reason) => {
  console.error('Yakalanmamış Promise hatası:', reason);
});
