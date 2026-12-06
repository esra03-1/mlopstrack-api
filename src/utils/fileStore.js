/**
 * src/utils/fileStore.js
 * Dosya tabanlı kalıcı veri katmanı (fs/promises).
 * - Veriler src/data/tasks.json dosyasında JSON dizisi olarak saklanır.
 * - Sunucu yeniden başlatılsa da veriler korunur.
 * - Eşzamanlı yazma isteklerinde veri kaybını önlemek için tüm
 *   "oku -> değiştir -> yaz" işlemleri bir kilit (Promise kuyruğu) ile sıraya alınır.
 * - Yazma işlemi önce geçici dosyaya yapılır, ardından asıl dosyanın yerine
 *   taşınır (atomic write); böylece yazma sırasında oluşan bir kesinti
 *   tasks.json dosyasını bozmaz.
 */
const fs = require('fs/promises');
const path = require('path');
const AppError = require('./AppError');

// Testlerde farklı bir veri dosyası kullanılabilmesi için ortam değişkeni desteği
const DATA_FILE = process.env.TASKS_FILE
  ? path.resolve(process.env.TASKS_FILE)
  : path.join(__dirname, '..', 'data', 'tasks.json');

// Yazma kilidi: her değişiklik bir önceki tamamlandıktan sonra çalışır
let lock = Promise.resolve();

/** Verilen fonksiyonu kilit altında (sıralı) çalıştırır. */
function withLock(fn) {
  const run = lock.then(fn);
  // Bir işlem hata verse bile kuyruk kilitli kalmasın
  lock = run.catch(() => {});
  return run;
}

/** Veri dosyası yoksa boş bir dizi ile oluşturur. */
async function ensureDataFile() {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, '[]\n', 'utf-8');
  }
}

/** Tüm görevleri dosyadan okur. */
async function readTasks() {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, 'utf-8');

  if (!raw.trim()) return [];

  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('Veri bir dizi değil');
    return data;
  } catch (err) {
    throw new AppError('Veri dosyası okunamadı: tasks.json geçerli bir JSON dizisi değil.', 500);
  }
}

/** Görev dizisini dosyaya güvenli (atomic) şekilde yazar. */
async function writeTasks(tasks) {
  const content = `${JSON.stringify(tasks, null, 2)}\n`;
  const tempFile = `${DATA_FILE}.${process.pid}.tmp`;
  try {
    await fs.writeFile(tempFile, content, 'utf-8');
    await fs.rename(tempFile, DATA_FILE);
  } catch (err) {
    // Bazı ortamlarda (örn. OneDrive / antivirüs kilidi) rename başarısız olabilir;
    // bu durumda doğrudan yazmaya geri dönülür.
    await fs.writeFile(DATA_FILE, content, 'utf-8');
    await fs.rm(tempFile, { force: true });
  }
}

/**
 * Görev listesini kilit altında okuyup değiştirmeye olanak tanır.
 * mutator fonksiyonu diziyi yerinde değiştirir ve bir sonuç döndürür.
 * mutator hata fırlatırsa dosyaya hiçbir şey yazılmaz.
 * @param {(tasks: Array) => any} mutator
 */
function modifyTasks(mutator) {
  return withLock(async () => {
    const tasks = await readTasks();
    const result = await mutator(tasks);
    await writeTasks(tasks);
    return result;
  });
}

module.exports = {
  DATA_FILE,
  readTasks,
  modifyTasks,
};
