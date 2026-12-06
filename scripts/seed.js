/**
 * scripts/seed.js
 * src/data/tasks.json dosyasını başlangıç verileriyle (src/data/seed-tasks.json) sıfırlar.
 * Testlerden / demo çekimlerinden önce veriyi temiz duruma getirmek için kullanılır.
 *
 * Kullanım: npm run seed
 */
const fs = require('fs/promises');
const path = require('path');

const SEED_FILE = path.join(__dirname, '..', 'src', 'data', 'seed-tasks.json');
const DATA_FILE = path.join(__dirname, '..', 'src', 'data', 'tasks.json');

async function seed() {
  try {
    const seedData = JSON.parse(await fs.readFile(SEED_FILE, 'utf-8'));
    await fs.writeFile(DATA_FILE, `${JSON.stringify(seedData, null, 2)}\n`, 'utf-8');
    console.log(`✔ tasks.json başlangıç verileriyle sıfırlandı (${seedData.length} görev).`);
  } catch (err) {
    console.error('✖ Seed işlemi başarısız:', err.message);
    process.exit(1);
  }
}

seed();
