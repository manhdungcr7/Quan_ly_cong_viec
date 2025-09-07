/* Lightweight IndexedDB helper for offline schedules
   API:
   - idb.init(dbName, version, upgradeCallback)
   - idb.put(store, value, key?)
   - idb.getAll(store)
   - idb.clear(store)
*/
(function(){
  const DB_NAME = 'khoa_anninh_db';
  const DB_VERSION = 7;
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
  req.onupgradeneeded = (e) => {
        const db = req.result;
        if (!db.objectStoreNames.contains('teachingSchedules')) {
          db.createObjectStore('teachingSchedules', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('workSchedules')) {
          db.createObjectStore('workSchedules', { keyPath: 'id' });
        }
        // Exams module stores
        if (!db.objectStoreNames.contains('examPlans')) {
          db.createObjectStore('examPlans', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('gradingClasses')) {
          db.createObjectStore('gradingClasses', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('examMarks')) {
          db.createObjectStore('examMarks', { keyPath: 'classId' });
        }
        // Exam papers (ra đề/đáp án)
        if (!db.objectStoreNames.contains('examPapers')) {
          db.createObjectStore('examPapers', { keyPath: 'id' });
        }
        // Invigilation assignments
        if (!db.objectStoreNames.contains('invigilations')) {
          db.createObjectStore('invigilations', { keyPath: 'id' });
        }
        // Course files module store
        if (!db.objectStoreNames.contains('courseFiles')) {
          db.createObjectStore('courseFiles', { keyPath: 'id' });
        }
        // Core app stores
        if (!db.objectStoreNames.contains('documents_incoming')) {
          db.createObjectStore('documents_incoming', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('documents_outgoing')) {
          db.createObjectStore('documents_outgoing', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('staff')) {
          db.createObjectStore('staff', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('users')) {
          db.createObjectStore('users', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('reminders')) {
          db.createObjectStore('reminders', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function tx(storeName, mode) {
    const db = await open();
    return db.transaction(storeName, mode).objectStore(storeName);
  }

  async function put(storeName, value) {
    const store = await tx(storeName, 'readwrite');
    return new Promise((res, rej) => {
      const req = store.put(value);
      req.onsuccess = () => res(true);
      req.onerror = () => rej(req.error);
    });
  }

  async function bulkPut(storeName, values) {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(storeName, 'readwrite');
      const store = t.objectStore(storeName);
      values.forEach(v => store.put(v));
      t.oncomplete = () => res(true);
      t.onerror = () => rej(t.error);
    });
  }

  async function getAll(storeName) {
    const store = await tx(storeName, 'readonly');
    return new Promise((res, rej) => {
      const req = store.getAll();
      req.onsuccess = () => res(req.result || []);
      req.onerror = () => rej(req.error);
    });
  }

  async function clear(storeName) {
    const store = await tx(storeName, 'readwrite');
    return new Promise((res, rej) => {
      const req = store.clear();
      req.onsuccess = () => res(true);
      req.onerror = () => rej(req.error);
    });
  }

  window.idb = { open, put, bulkPut, getAll, clear };
})();
