/* Reminders React Widget - mounts into #reminders-root when dashboard is visible */
(function(){
  if (!window.React || !window.ReactDOM || !React.createElement) { console.warn('React not available; skipping reminders widget'); return; }
  const { createElement: h, useState, useMemo, useEffect } = React;

  // Storage bridge that talks to StorageManager (already defined in storage.js)
  const bridge = window.remindersBridge || {
    list: () => (window.storageManager?.getReminders?.() || []),
    create: (t) => window.storageManager?.addReminder?.(t),
    update: (id, u) => window.storageManager?.updateReminder?.(id, u),
    remove: (id) => window.storageManager?.deleteReminder?.(id),
    reorder: (ids) => window.storageManager?.reorderReminders?.(ids),
    users: () => (window.storageManager?.getStaff?.() || []).map(u => u.fullName || u.name || u.email).filter(Boolean)
  };

  function useTasks(){
    const [tasks, setTasks] = useState(() => bridge.list());
    const refresh = () => setTasks(bridge.list());
    const create = (t) => { bridge.create(t); refresh(); };
    const update = (id, u) => { bridge.update(id, u); refresh(); };
    const remove = (id) => { bridge.remove(id); refresh(); };
    return { tasks, refresh, create, update, remove };
  }

  function App(){
    const { tasks, create, update, remove } = useTasks();
    const [q, setQ] = useState('');
    const [filter, setFilter] = useState({ status:'', priority:'', assignee:'' });
    const filtered = useMemo(() => tasks.filter(t => {
      const mq = !q || (t.title||'').toLowerCase().includes(q.toLowerCase());
      const ms = !filter.status || t.status===filter.status;
      const mp = !filter.priority || t.priority===filter.priority;
      const ma = !filter.assignee || (t.assignees||[]).includes(filter.assignee);
      return mq && ms && mp && ma;
    }), [tasks, q, filter]);

    return h('div', { className:'tw-space-y-2' }, [
      h('div', { className:'tw-flex tw-flex-wrap tw-items-center tw-gap-2' }, [
        h('input', { className:'tw-border tw-rounded-lg tw-px-3 tw-py-2', placeholder:'Tìm nhắc việc...', value:q, onChange:e=>setQ(e.target.value)}),
        h('select', { className:'tw-border tw-rounded-lg tw-px-3 tw-py-2', onChange:e=>setFilter({...filter, status:e.target.value}) }, [h('option',{value:''},'Trạng thái'),'not_started','in_progress','waiting','deferred','done'].map(s=>h('option',{key:s,value:s},s))),
        h('select', { className:'tw-border tw-rounded-lg tw-px-3 tw-py-2', onChange:e=>setFilter({...filter, priority:e.target.value}) }, [h('option',{value:''},'Ưu tiên'),'low','medium','high'].map(s=>h('option',{key:s,value:s},s))),
        h('button', { className:'tw-ml-auto tw-px-3 tw-py-2 tw-rounded-md tw-bg-blue-600 tw-text-white', onClick:()=>create({ title:'Nhắc việc mới', status:'not_started', priority:'medium', progress:0, assignees:[] }) }, 'Thêm')
      ]),
      h('div', { className:'tw-grid tw-grid-cols-1 md:tw-grid-cols-2 xl:tw-grid-cols-3 tw-gap-3' },
        filtered.map(t => h('div',{ key:t.id, className:'tw-rounded-xl tw-border tw-border-slate-200 tw-bg-white tw-p-3' }, [
          h('div', { className:'tw-font-semibold tw-truncate' }, t.title||'Nhắc việc'),
          h('div', { className:'tw-text-xs tw-text-slate-500' }, t.deadline? new Date(t.deadline).toLocaleDateString('vi-VN') : '—'),
          h('div', { className:'tw-h-1.5 tw-rounded-full tw-bg-slate-100 tw-mt-2' }, h('div', { className:'tw-h-1.5 tw-rounded-full tw-bg-sky-400', style:{ width: `${Math.max(0, Math.min(100, t.progress||0))}%` } })),
          h('div', { className:'tw-flex tw-justify-end tw-gap-2 tw-mt-2' }, [
            h('button', { className:'tw-w-8 tw-h-8 tw-rounded-md tw-bg-emerald-500 tw-text-white', onClick:()=>update(t.id,{ status:'done', progress:100 }) }, h('i',{className:'fas fa-check'})),
            h('button', { className:'tw-w-8 tw-h-8 tw-rounded-md tw-bg-rose-500 tw-text-white', onClick:()=>remove(t.id) }, h('i',{className:'fas fa-trash'}))
          ])
        ]))
      )
    ]);
  }

  function mount(){
    const root = document.getElementById('reminders-root');
    if (!root) return;
    root.style.display = '';
    try {
      if (ReactDOM.createRoot) {
        ReactDOM.createRoot(root).render(h(App));
      } else if (ReactDOM.render) {
        ReactDOM.render(h(App), root);
      } else {
        throw new Error('ReactDOM not available');
      }
    } catch (e) {
      console.warn('Mount React reminders failed', e);
    }
  }

  // Expose mount to dashboard
  window.__mountRemindersReact = mount;
})();
