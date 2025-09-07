// Database bootstrapper for offline IndexedDB integration
// Provides light hooks to mirror LocalStorage data to IndexedDB and hydrate from it on startup
(function(){
  const STORES = ['documents_incoming','documents_outgoing','assets','staff','users','reminders'];

  async function safeGetAll(store){ try { return await window.idb?.getAll?.(store) || []; } catch { return []; } }
  async function safeClear(store){ try { return await window.idb?.clear?.(store); } catch { return false; } }
  async function safeBulkPut(store, arr){ try { return await window.idb?.bulkPut?.(store, arr) || false; } catch { return false; } }

  function ensureIds(arr){
    return (Array.isArray(arr)?arr:[]).map(item => {
      if (!item || typeof item !== 'object') return item;
      if (!item.id) item.id = (Math.random().toString(36).slice(2)+Date.now());
      return item;
    });
  }

  async function mirrorKeyToIDB(key, value){
    if (!window.idb) return;
    if (key === 'documents' && value && typeof value === 'object'){
      const inc = ensureIds(value.incoming || []);
      const out = ensureIds(value.outgoing || []);
      await safeClear('documents_incoming');
      await safeClear('documents_outgoing');
      await safeBulkPut('documents_incoming', inc);
      await safeBulkPut('documents_outgoing', out);
      return;
    }
    const map = { assets:'assets', staff:'staff', users:'users', reminders:'reminders' };
    const store = map[key];
    if (store){
      const arr = ensureIds(value || []);
      await safeClear(store); await safeBulkPut(store, arr);
    }
  }

  async function loadAllIntoLocal(sm){
    if (!window.idb || !sm) return false;
    try {
      const inc = await safeGetAll('documents_incoming');
      const out = await safeGetAll('documents_outgoing');
      const assets = await safeGetAll('assets');
      const staff = await safeGetAll('staff');
      const users = await safeGetAll('users');
      const reminders = await safeGetAll('reminders');
      if ((inc.length+out.length+assets.length+staff.length+users.length+reminders.length) === 0) return false;
      // Only hydrate when local is empty or missing to avoid clobbering active session
      const docsLocal = sm.getDocuments();
      const emptyDocs = (!docsLocal.incoming?.length && !docsLocal.outgoing?.length);
      if (emptyDocs){ sm.setData('documents', { incoming: inc, outgoing: out }); }
      if (!(sm.getData('assets')||[]).length && assets.length) sm.setData('assets', assets);
      if (!(sm.getData('staff')||[]).length && staff.length) sm.setData('staff', staff);
      if (!(sm.getData('users')||[]).length && users.length) sm.setData('users', users);
      if (!(sm.getData('reminders')||[]).length && reminders.length) sm.setData('reminders', reminders);
      return true;
    } catch { return false; }
  }

  function attachMirroring(sm){
    if (!sm || sm.__mirroringAttached) return;
    sm.__mirroringAttached = true;
    const originalSetData = sm.setData.bind(sm);
    sm.setData = function(key, data){
      const ok = originalSetData(key, data);
      // fire-and-forget IDB mirror
      mirrorKeyToIDB(key, data);
      return ok;
    };
  }

  window.Database = {
    bootstrap: async function(storageManager){
      try { await window.idb?.open?.(); } catch {}
      await loadAllIntoLocal(storageManager);
      attachMirroring(storageManager);
    },
    mirrorKeyToIDB,
    loadAllIntoLocal
  };
})();
