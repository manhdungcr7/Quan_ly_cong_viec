(function(){
  if (!window.React || !window.ReactDOM) { console.warn('React not available; skip course-files module'); return; }
  const { useState, useMemo, useEffect } = React;

  const genId = () => 'CF_' + Math.random().toString(36).slice(2,9);
  const todayISO = () => new Date().toISOString().slice(0,10);
  const formatVN = (iso) => { if(!iso) return ''; try{ const d=new Date(iso); return d.toLocaleDateString('vi-VN'); }catch{ return iso; } };

  // Checklist definition (MVP)
  const CHECKS = [
    { key:'outline', label:'Đề cương' },
    { key:'slides', label:'Slide bài giảng' },
    { key:'questions', label:'Câu hỏi/Trắc nghiệm' },
    { key:'grading', label:'Đáp án/Thang điểm' },
    { key:'refs', label:'Tài liệu tham khảo' }
  ];

  const StatusPill = ({ status }) => {
    const map = { draft:['#e2e8f0','#334155','Nháp'], pending:['#fef3c7','#b45309','Chờ duyệt'], approved:['#dcfce7','#15803d','Đã duyệt'], rejected:['#fee2e2','#b91c1c','Từ chối'] };
    const v = map[status] || map.draft; const bg=v[0], color=v[1], label=v[2];
    return React.createElement('span',{style:{background:bg,color, padding:'2px 8px', borderRadius:9999, fontSize:12, fontWeight:700}},label);
  };

  const Toolbar = ({ search, setSearch, filters, setFilters, onAdd }) => (
    React.createElement('div',{className:'tw-px-5 tw-py-3 tw-space-y-3'},
      React.createElement('div',{className:'tw-flex tw-items-center tw-justify-end tw-gap-2'},
        React.createElement('button',{className:'tw-inline-flex tw-items-center tw-gap-2 tw-bg-blue-600 tw-text-white tw-text-sm tw-font-medium tw-px-4 tw-py-2 tw-rounded-full', onClick:onAdd}, React.createElement('i',{className:'fas fa-plus'}),'Thêm hồ sơ')
      ),
      React.createElement('div',{className:'tw-relative'},
        React.createElement('input',{className:'tw-w-full tw-pl-10 tw-pr-4 tw-py-2.5 tw-border tw-border-gray-200 tw-rounded-full', placeholder:'Tìm theo học phần / giảng viên...', value:search, onChange:e=>setSearch(e.target.value)}),
        React.createElement('i',{className:'fas fa-search tw-absolute tw-left-3.5 tw-top-1/2 -tw-translate-y-1/2 tw-text-slate-400'})
      ),
      React.createElement('div',{className:'tw-flex tw-flex-wrap tw-items-center tw-gap-2'},
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.status||'', onChange:e=>setFilters(f=>({...f,status:e.target.value}))},
          React.createElement('option',{value:''},'Trạng thái'),
          React.createElement('option',{value:'draft'},'Nháp'),
          React.createElement('option',{value:'pending'},'Chờ duyệt'),
          React.createElement('option',{value:'approved'},'Đã duyệt'),
          React.createElement('option',{value:'rejected'},'Từ chối')
        ),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300', onClick:()=>{ setSearch(''); setFilters({status:''}); }},'Xóa lọc')
      )
    )
  );

  const ListTable = ({ rows, onOpen }) => (
    React.createElement('div',{className:'tw-px-5 tw-pb-5'},
      React.createElement('div',{className:'tw-overflow-x-auto tw-rounded-lg tw-shadow-sm tw-border tw-border-gray-200'},
        React.createElement('table',{className:'tw-min-w-full tw-text-sm tw-font-sans tw-bg-white tw-text-slate-800'},
          React.createElement('thead',{className:'tw-bg-slate-50'},
            React.createElement('tr',{className:'tw-text-left'},
              ['Mã HP','Tên học phần','Nhóm','Giảng viên','Cập nhật','Trạng thái','Thao tác'].map(h=>React.createElement('th',{key:h,className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},h))
            )
          ),
          React.createElement('tbody',null,
            rows.map(r=>React.createElement('tr',{key:r.id,className:'tw-border-b tw-border-gray-200 hover:tw-bg-slate-50'},
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.courseCode||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.courseName||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.group||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.lecturer||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.updatedAt?formatVN(r.updatedAt):''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, React.createElement(StatusPill,{status:r.status||'draft'})),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, React.createElement('button',{className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-slate-100', onClick:()=>onOpen(r)}, React.createElement('i',{className:'fas fa-pen'})))
            ))
          )
        )
      )
    )
  );

  const Checklist = ({ value, onChange, disabled }) => React.createElement('div',{className:'tw-grid tw-grid-cols-2 tw-gap-2'},
    CHECKS.map(c=> React.createElement('label',{key:c.key, className:'tw-flex tw-items-center tw-gap-2 tw-text-sm'},
      React.createElement('input',{type:'checkbox', checked:!!value[c.key], disabled, onChange:e=>onChange({...value,[c.key]:e.target.checked})}),
      React.createElement('span',null,c.label)
    ))
  );

  const Drawer = ({ open, onClose, record, onSaved }) => {
    const isNew = !record?.id;
    const [form,setForm] = useState(()=> record || { id:genId(), courseCode:'', courseName:'', group:'', lecturer:'', checklist:{}, status:'draft', createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() });
    useEffect(()=>{ if(record){ setForm({...record}); } },[record]);

    const saveDraft = async() => {
      const rec = { ...form, status: form.status==='approved'? 'approved':'draft', updatedAt:new Date().toISOString() };
      await window.idb?.put?.('courseFiles', rec);
      onSaved?.(rec);
      alert('Đã lưu nháp');
      onClose();
    };

    const submit = async() => {
      const rec = { ...form, status:'pending', submittedAt: new Date().toISOString(), updatedAt:new Date().toISOString() };
      await window.idb?.put?.('courseFiles', rec);
      onSaved?.(rec);
      alert('Đã gửi duyệt');
      onClose();
    };

    if(!open) return null;
    return React.createElement('div',{className:'tw-fixed tw-inset-0 tw-bg-black/30 tw-flex tw-justify-end', style:{zIndex:1000}},
      React.createElement('div',{className:'tw-h-full tw-w-[640px] max:tw-w-[95vw] tw-bg-white tw-border-l tw-border-slate-200 tw-shadow-xl tw-flex tw-flex-col'},
        React.createElement('div',{className:'tw-p-4 tw-border-b tw-border-slate-200 tw-flex tw-items-center tw-justify-between'},
          React.createElement('div',{className:'tw-font-semibold tw-text-slate-800'}, isNew? 'Thêm hồ sơ bài' : 'Cập nhật hồ sơ bài'),
          React.createElement('button',{className:'tw-w-8 tw-h-8 tw-rounded-full hover:tw-bg-slate-100', onClick:onClose, title:'Đóng'}, '×')
        ),
        React.createElement('div',{className:'tw-p-5 tw-space-y-4 tw-overflow-auto'},
          React.createElement('div',{className:'tw-grid tw-grid-cols-2 tw-gap-3'},
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Mã học phần'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.courseCode, onChange:e=>setForm(f=>({...f,courseCode:e.target.value}))})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Tên học phần'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.courseName, onChange:e=>setForm(f=>({...f,courseName:e.target.value}))})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Nhóm/Lớp'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.group, onChange:e=>setForm(f=>({...f,group:e.target.value}))})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Giảng viên phụ trách'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.lecturer, onChange:e=>setForm(f=>({...f,lecturer:e.target.value}))})
            )
          ),
          React.createElement('div',null,
            React.createElement('div',{className:'tw-text-sm tw-font-semibold tw-text-slate-700 tw-mb-2'},'Checklist tài liệu'),
            React.createElement(Checklist,{ value: form.checklist||{}, onChange:v=>setForm(f=>({...f, checklist:v})) })
          ),
          React.createElement('div',{className:'tw-text-xs tw-text-slate-500'},'Tip: lưu nháp trước, sau đó Gửi duyệt khi đã đủ hồ sơ.')
        ),
        React.createElement('div',{className:'tw-p-4 tw-border-t tw-border-slate-200 tw-flex tw-justify-between'},
          React.createElement('div',{className:'tw-text-sm tw-text-slate-500'}, form.updatedAt? `Cập nhật: ${formatVN(form.updatedAt)}` : ''),
          React.createElement('div',{className:'tw-flex tw-gap-2'},
            React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-border tw-border-slate-300', onClick:saveDraft},'Lưu nháp'),
            React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-blue-600 tw-text-white', onClick:submit},'Gửi duyệt')
          )
        )
      )
    );
  };

  const App = () => {
    const [rows,setRows] = useState([]);
    const [search,setSearch] = useState('');
    const [filters,setFilters] = useState({ status:'' });
    const [drawer,setDrawer] = useState({ open:false, record:null });

    useEffect(()=>{ (async()=>{ const all = await window.idb?.getAll?.('courseFiles')||[]; setRows(all); })(); },[]);

    const filtered = useMemo(()=>{
      const q = (search||'').toLowerCase();
      return rows.filter(r=>
        (!filters.status || r.status===filters.status) &&
        (!q || [r.courseCode,r.courseName,r.group,r.lecturer].some(x=> String(x||'').toLowerCase().includes(q)))
      ).sort((a,b)=> (b.updatedAt||'').localeCompare(a.updatedAt||''));
    }, [rows, search, filters]);

    const openNew = () => setDrawer({ open:true, record:{ id:genId(), courseCode:'', courseName:'', group:'', lecturer:'', checklist:{}, status:'draft', createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() } });
    const openEdit = (rec) => setDrawer({ open:true, record:rec });
    const onSaved = async()=>{ const all=await window.idb?.getAll?.('courseFiles')||[]; setRows(all); };

    return React.createElement('div',{className:'tw-font-sans tw-text-slate-800'},
      React.createElement('div',{className:'tw-border-b tw-border-slate-200 tw-px-5 tw-py-3 tw-flex tw-items-center tw-justify-between'},
        React.createElement('div',{className:'tw-text-lg tw-font-semibold'},'Hồ sơ bài/giảng'),
        React.createElement('div',null)
      ),
      React.createElement(Toolbar,{ search, setSearch, filters, setFilters, onAdd: openNew }),
      filtered.length>0
        ? React.createElement(ListTable,{ rows: filtered, onOpen: openEdit })
        : React.createElement('div',{className:'tw-px-5 tw-py-10 tw-text-center tw-text-slate-500'}, 'Chưa có hồ sơ. Bấm "Thêm hồ sơ" để tạo mới.'),
      React.createElement(Drawer,{ open: drawer.open, record: drawer.record, onClose: ()=>setDrawer({open:false,record:null}), onSaved })
    );
  };

  function mountInto(container){
    if(!container) return false;
    try{
      ReactDOM.render(React.createElement(App), container);
      return true;
    }catch(e){ console.error('CourseFiles render failed', e); return false; }
  }

  window.CourseFilesModule = { renderInto: mountInto };
})();
