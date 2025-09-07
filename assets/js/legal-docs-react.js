(function(){
  if (!window.React || !window.ReactDOM || !React.createElement || !React.useState || (!ReactDOM.createRoot && !ReactDOM.render)) {
    console.warn('React runtime incomplete; skip legal-docs module');
    return;
  }
  const { useState, useMemo } = React;

  // Utilities
  const formatVN = (iso) => { if (!iso) return ''; try { const d = new Date(iso); return d.toLocaleDateString('vi-VN'); } catch { return iso; } };
  const initials = (name='') => name.split(' ').filter(Boolean).map(p=>p[0]).join('').slice(0,2).toUpperCase();

  // Sample data across categories (fallback if no local data)
  const SAMPLE = {
    legal: [
      { id:1, title:'Nghị định 104/2025/NĐ-CP hướng dẫn Luật Công chứng', number:'104/2025/NĐ-CP', issued:'2025-05-15', agency:'Chính phủ', type:'Nghị định', status:'active', updatedBy:'Nguyễn A', updatedAt:'2025-08-01' },
      { id:2, title:'Thông tư 32/2025/TT-BTC về hóa đơn, chứng từ', number:'32/2025/TT-BTC', issued:'2025-05-31', agency:'Bộ Tài chính', type:'Thông tư', status:'active', updatedBy:'Trần B', updatedAt:'2025-08-10' },
      { id:3, title:'Quyết định 2598/QĐ-BYT 2025 về Dinh dưỡng lâm sàng', number:'2598/QĐ-BYT', issued:'2025-08-18', agency:'Bộ Y tế', type:'Quyết định', status:'active', updatedBy:'Lê C', updatedAt:'2025-08-18' },
      { id:4, title:'Nghị định 226/2025/NĐ-CP sửa đổi hướng dẫn Luật Đất đai', number:'226/2025/NĐ-CP', issued:'2025-08-15', agency:'Chính phủ', type:'Nghị định', status:'expiring', updatedBy:'Phạm D', updatedAt:'2025-08-16' },
    ],
    conclusions: [
      { id:5, title:'Kết luận điều tra vụ việc A', number:'KLĐT-01/2025', issued:'2025-07-02', agency:'Cơ quan điều tra', type:'Kết luận', status:'active', updatedBy:'Nguyễn E', updatedAt:'2025-07-29' },
    ],
    drafts: [
      { id:6, title:'Dự thảo Nghị định về An ninh mạng', number:'DT-ANM-2025', issued:'2025-06-21', agency:'Bộ Công an', type:'Dự thảo', status:'expired', updatedBy:'Mai F', updatedAt:'2025-06-22' },
    ],
    others: [
      { id:7, title:'Quy chế nội bộ về quản lý tài liệu', number:'QC-QLTL-2025', issued:'2025-03-12', agency:'Khoa ANDT', type:'Quy chế', status:'active', updatedBy:'Võ G', updatedAt:'2025-04-01' },
    ]
  };

  // Components
  const TopBar = () => null; // Ẩn tiêu đề và breadcrumb theo yêu cầu

  // Breadcrumbs merged into TopBar

  const CategoryTabs = ({ active, onChange }) => {
    const tabs = [
      { key:'legal', label:'Văn bản pháp luật' },
      { key:'conclusions', label:'Kết luận điều tra' },
      { key:'drafts', label:'Dự thảo' },
      { key:'others', label:'Quy định khác' },
    ];
    return React.createElement('div', { className:'tw-px-5 tw-pt-3 tw-pb-3 tw-border-b tw-border-slate-200' },
      React.createElement('div', { className:'tw-flex tw-gap-2 tw-flex-wrap' },
        tabs.map(t => React.createElement('button', {
          key:t.key, onClick:()=>onChange(t.key),
          className: 'tw-text-sm tw-px-4 tw-py-2 tw-font-medium tw-border-b-2 ' + (active===t.key ? 'tw-border-blue-600 tw-text-blue-600' : 'tw-border-transparent tw-text-slate-700 hover:tw-text-blue-600 hover:tw-border-slate-200')
        }, t.label))
      )
    );
  };

  // Notification bar removed for cleaner header per request

  const ExportDropdown = ({ onExcel, onPdf, onPrint }) => {
    const [open, setOpen] = useState(false);
    const toggle = () => setOpen(v=>!v);
    return React.createElement('div', { className:'tw-relative' },
      React.createElement('button', { className:'tw-inline-flex tw-items-center tw-gap-2 tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-border tw-border-slate-300 hover:tw-bg-slate-50', onClick:toggle },
        React.createElement('i', { className:'fas fa-file-export tw-text-slate-600' }), 'Xuất/In', React.createElement('i', { className:'fas fa-chevron-down tw-text-xs tw-text-slate-500' })
      ),
      open && React.createElement('div', { className:'tw-absolute tw-right-0 tw-mt-2 tw-w-44 tw-bg-white tw-rounded-md tw-shadow-lg tw-border tw-border-slate-200 z-[10]' },
        React.createElement('button', { className:'tw-w-full tw-text-left tw-px-3 tw-py-2 hover:tw-bg-slate-50', onClick:()=>{ setOpen(false); onExcel(); } }, React.createElement('i', { className:'fas fa-file-excel tw-mr-2 tw-text-emerald-600' }), 'Xuất Excel'),
        React.createElement('button', { className:'tw-w-full tw-text-left tw-px-3 tw-py-2 hover:tw-bg-slate-50', onClick:()=>{ setOpen(false); onPdf(); } }, React.createElement('i', { className:'fas fa-file-pdf tw-mr-2 tw-text-rose-600' }), 'Xuất PDF'),
        React.createElement('button', { className:'tw-w-full tw-text-left tw-px-3 tw-py-2 hover:tw-bg-slate-50', onClick:()=>{ setOpen(false); onPrint(); } }, React.createElement('i', { className:'fas fa-print tw-mr-2 tw-text-slate-600' }), 'In')
      )
    );
  };

  const Toolbar = ({ search, setSearch, filters, setFilters, types, agencies, onAdd, onExcel, onPdf, onPrint, columns, setColumns }) => (
    React.createElement('div', { className:'tw-px-5 tw-py-3 tw-space-y-3' },
      // Top row: buttons, right aligned
      React.createElement('div', { className:'tw-flex tw-items-center tw-justify-end tw-gap-2' },
        React.createElement(ColumnsMenu, { columns, setColumns }),
        React.createElement(ExportDropdown, { onExcel, onPdf, onPrint }),
        React.createElement('button', { className:'tw-inline-flex tw-items-center tw-gap-2 tw-bg-blue-600 hover:tw-bg-blue-700 tw-text-white tw-text-sm tw-font-medium tw-px-4 tw-py-2 tw-rounded-full', onClick:onAdd, title:'Thêm văn bản mới' }, React.createElement('i', { className:'fas fa-plus' }), 'Thêm văn bản mới')
      ),
      // Search
      React.createElement('div', { className:'tw-relative' },
        React.createElement('input', { className:'tw-w-full tw-pl-10 tw-pr-4 tw-py-2.5 tw-border tw-border-gray-200 tw-rounded-full focus:tw-ring-2 focus:tw-ring-blue-600', placeholder:'Tìm kiếm theo số hiệu hoặc tiêu đề...', value:search, onChange:e=>setSearch(e.target.value) }),
        React.createElement('i', { className:'fas fa-search tw-absolute tw-left-3.5 tw-top-1/2 -tw-translate-y-1/2 tw-text-slate-400' })
      ),
      // Filters row
      React.createElement('div', { className:'tw-flex tw-flex-wrap tw-items-center tw-gap-2' },
        React.createElement('input', { type:'date', className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.from||'', onChange:e=>setFilters(f=>({...f,from:e.target.value})) , placeholder:'Từ ngày', title:'Từ ngày'}),
        React.createElement('input', { type:'date', className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.to||'', onChange:e=>setFilters(f=>({...f,to:e.target.value})) , placeholder:'Đến ngày', title:'Đến ngày'}),
        React.createElement('select', { className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.type||'', onChange:e=>setFilters(f=>({...f,type:e.target.value})) },
          React.createElement('option', { value:'' }, 'Loại văn bản'), types.map(t=>React.createElement('option', { key:t, value:t }, t))
        ),
        React.createElement('select', { className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.agency||'', onChange:e=>setFilters(f=>({...f,agency:e.target.value})) },
          React.createElement('option', { value:'' }, 'Cơ quan ban hành'), agencies.map(a=>React.createElement('option', { key:a, value:a }, a))
        ),
        React.createElement('select', { className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.status||'', onChange:e=>setFilters(f=>({...f,status:e.target.value})) },
          React.createElement('option', { value:'' }, 'Trạng thái'),
          React.createElement('option', { value:'active' }, 'Còn hiệu lực'),
          React.createElement('option', { value:'expiring' }, 'Sắp hết hiệu lực'),
          React.createElement('option', { value:'expired' }, 'Hết hiệu lực')
        ),
  React.createElement('button', { className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300 hover:tw-bg-slate-50', onClick:()=>{ setSearch(''); setFilters({ from:'', to:'', type:'', agency:'', status:'' }); } }, 'Xóa lọc')
      )
    )
  );

  const ColumnsMenu = ({ columns, setColumns }) => {
    const [open, setOpen] = useState(false);
    const toggle = () => setOpen(v=>!v);
    const setCol = (key) => setColumns(prev => ({ ...prev, [key]: !prev[key] }));
    return React.createElement('div', { className:'tw-relative' },
      React.createElement('button', { className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200 hover:tw-bg-slate-200', onClick:toggle, title:'Chọn cột hiển thị', 'aria-haspopup':'true' },
        React.createElement('i', { className:'fas fa-sliders-h tw-mr-1' }), 'Cột'
      ),
      open && React.createElement('div', { className:'tw-absolute tw-right-0 tw-mt-2 tw-bg-white dark:tw-bg-slate-800 tw-text-slate-800 dark:tw-text-slate-200 tw-rounded-md tw-shadow-lg tw-border tw-border-slate-200 dark:tw-border-slate-700 tw-p-3 tw-w-48 z-[10]' },
        Object.entries(columns).map(([k,v]) => React.createElement('label', { key:k, className:'tw-flex tw-items-center tw-gap-2 tw-text-sm tw-py-1' },
          React.createElement('input', { type:'checkbox', checked:v, onChange:()=>setCol(k) }),
          React.createElement('span', null, k==='title'?'Tiêu đề':k==='number'?'Số hiệu':k==='agency'?'Cơ quan ban hành':k==='issued'?'Ngày ban hành':'Trạng thái hiệu lực')
        ))
      )
    );
  };
  // Removed GlobalActions; integrated into Toolbar

  const StatusPill = ({ status }) => {
    const map = { active:['tw-bg-emerald-100','tw-text-emerald-700','Còn hiệu lực'], expired:['tw-bg-rose-100','tw-text-rose-700','Hết hiệu lực'], expiring:['tw-bg-amber-100','tw-text-amber-700','Sắp hết hiệu lực'] };
    const [bg, text, label] = map[status] || map.active;
    return React.createElement('span', { className:`tw-inline-flex tw-items-center tw-gap-1 tw-text-xs tw-font-medium tw-rounded-full tw-px-2 tw-py-1 ${bg} ${text}` },
      React.createElement('span', { className:`tw-w-1.5 tw-h-1.5 tw-rounded-full ${text.replace('tw-text','tw-bg')}` }), label
    );
  };

  const Table = ({ rows, columns, onView, onDownload }) => (
    React.createElement('div', { className:'tw-px-5 tw-pb-5' },
      React.createElement('div', { className:'tw-overflow-x-auto tw-rounded-lg tw-shadow-sm tw-border tw-border-gray-200' },
    React.createElement('table', { className:'tw-min-w-full tw-text-sm tw-font-sans tw-bg-white tw-text-slate-800' },
          React.createElement('thead', { className:'tw-bg-slate-50' },
            React.createElement('tr', { className:'tw-text-left' },
              columns.title && React.createElement('th', { className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600' }, 'Tiêu đề'),
              columns.number && React.createElement('th', { className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600' }, 'Số hiệu'),
              columns.agency && React.createElement('th', { className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600' }, 'Cơ quan ban hành'),
              columns.issued && React.createElement('th', { className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600' }, 'Ngày ban hành'),
              columns.status && React.createElement('th', { className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600' }, 'Trạng thái hiệu lực'),
              React.createElement('th', { className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600' }, 'Hành động')
            )
          ),
          React.createElement('tbody', null,
    rows.map((r,i) => React.createElement('tr', { key:r.id, className:'tw-border-b tw-border-gray-200 hover:tw-bg-slate-50' },
              columns.title && React.createElement('td', { className:'tw-px-6 tw-py-3 tw-max-w-[520px]' },
                React.createElement('button', { className:'tw-font-medium tw-text-blue-600 hover:tw-underline tw-text-left', onClick:()=>onView(r), title:'Xem chi tiết', 'aria-label':'Xem chi tiết' }, r.title)
              ),
              columns.number && React.createElement('td', { className:'tw-px-6 tw-py-3' }, r.number),
              columns.agency && React.createElement('td', { className:'tw-px-6 tw-py-3' }, r.agency),
              columns.issued && React.createElement('td', { className:'tw-px-6 tw-py-3' }, formatVN(r.issued)),
              columns.status && React.createElement('td', { className:'tw-px-6 tw-py-3' }, React.createElement(StatusPill, { status:r.status })),
              React.createElement('td', { className:'tw-px-6 tw-py-3' },
                React.createElement('div', { className:'tw-flex tw-items-center tw-gap-2' },
      React.createElement('button', { className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-sky-100 hover:tw-bg-sky-200 tw-flex tw-items-center tw-justify-center', onClick:()=>onView(r), title:'Xem', 'aria-label':'Xem' }, React.createElement('i', { className:'fas fa-eye tw-text-sky-700' })),
      React.createElement('button', { className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-slate-100 hover:tw-bg-slate-200 tw-flex tw-items-center tw-justify-center', onClick:()=>onDownload(r), title:'Tải xuống', 'aria-label':'Tải xuống' }, React.createElement('i', { className:'fas fa-download tw-text-slate-700' }))
                )
              )
            ))
          )
        )
      )
    )
  );

  const Pagination = ({ page, pageSize, total, setPage, setPageSize }) => {
    const pages = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(total / pageSize));
    const canPrev = page > 1; const canNext = page < pages;
    return React.createElement('div', { className:'tw-flex tw-items-center tw-justify-between tw-px-5 tw-py-3 tw-text-sm' },
      React.createElement('div', null, 'Tổng: ', total),
      React.createElement('div', { className:'tw-flex tw-items-center tw-gap-2' },
        React.createElement('select', { className:'tw-px-2 tw-py-1 tw-border tw-border-slate-300 tw-rounded-md', value:String(pageSize), onChange:e=>setPageSize(e.target.value==='all'?'all':parseInt(e.target.value)||10) },
          React.createElement('option', { value:'10' }, '10 / trang'),
          React.createElement('option', { value:'20' }, '20 / trang'),
          React.createElement('option', { value:'50' }, '50 / trang'),
          React.createElement('option', { value:'all' }, 'Tất cả')
        ),
        React.createElement('button', { disabled:!canPrev, onClick:()=>canPrev&&setPage(page-1), className:'tw-px-2 tw-py-1 tw-rounded-md tw-border tw-border-slate-300 disabled:tw-opacity-50 hover:tw-bg-slate-50' }, '‹'),
        React.createElement('span', null, 'Trang ', page, '/', pages),
        React.createElement('button', { disabled:!canNext, onClick:()=>canNext&&setPage(page+1), className:'tw-px-2 tw-py-1 tw-rounded-md tw-border tw-border-slate-300 disabled:tw-opacity-50 hover:tw-bg-slate-50' }, '›')
      )
    );
  };

  const DetailsModal = ({ item, onClose }) => {
    if (!item) return null;
    return React.createElement('div', { className:'tw-fixed tw-inset-0 tw-bg-slate-900/50 tw-flex tw-items-center tw-justify-center tw-z-[9999]' },
      React.createElement('div', { className:'tw-bg-white dark:tw-bg-slate-900 tw-text-slate-800 dark:tw-text-slate-100 tw-rounded-lg tw-shadow-xl tw-w-[92vw] tw-max-w-3xl tw-border tw-border-slate-200 dark:tw-border-slate-700' },
        React.createElement('div', { className:'tw-flex tw-justify-between tw-items-center tw-px-5 tw-py-3 tw-border-b tw-border-slate-200 dark:tw-border-slate-700' },
          React.createElement('h3', { className:'tw-font-semibold' }, 'Chi tiết văn bản'),
          React.createElement('button', { onClick:onClose, className:'tw-text-xl tw-text-slate-500 hover:tw-text-slate-700' }, '×')
        ),
        React.createElement('div', { className:'tw-p-5 tw-max-h-[70vh] tw-overflow-y-auto' },
          React.createElement('div', { className:'tw-grid tw-grid-cols-1 md:tw-grid-cols-2 tw-gap-6' },
            React.createElement('div', { className:'tw-space-y-4' },
              React.createElement('div', null,
                React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium' }, 'Tiêu đề'),
                React.createElement('div', { className:'tw-font-medium tw-text-slate-900' }, item.title)
              ),
              React.createElement('div', null,
                React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium' }, 'Số hiệu'),
                React.createElement('div', { className:'tw-text-slate-900' }, item.number || 'Chưa có')
              ),
              React.createElement('div', null,
                React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium' }, 'Cơ quan ban hành'),
                React.createElement('div', { className:'tw-text-slate-900' }, item.agency || 'Chưa có')
              ),
              React.createElement('div', null,
                React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium' }, 'Loại văn bản'),
                React.createElement('div', { className:'tw-text-slate-900' }, item.type || 'Chưa có')
              ),
              item.signer && React.createElement('div', null,
                React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium' }, 'Người ký'),
                React.createElement('div', { className:'tw-text-slate-900' }, item.signer)
              )
            ),
            React.createElement('div', { className:'tw-space-y-4' },
              React.createElement('div', null,
                React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium' }, 'Ngày ban hành'),
                React.createElement('div', { className:'tw-text-slate-900' }, formatVN(item.issued) || 'Chưa có')
              ),
              item.effectiveDate && React.createElement('div', null,
                React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium' }, 'Ngày có hiệu lực'),
                React.createElement('div', { className:'tw-text-slate-900' }, formatVN(item.effectiveDate))
              ),
              React.createElement('div', null,
                React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium' }, 'Trạng thái hiệu lực'),
                React.createElement(StatusPill, { status:item.status })
              ),
              React.createElement('div', null,
                React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium' }, 'Lịch sử cập nhật'),
                React.createElement('div', { className:'tw-text-slate-900 tw-text-sm' }, `${item.updatedBy || 'Hệ thống'} cập nhật ${formatVN(item.updatedAt) || 'không rõ'}`)
              )
            )
          ),
          (item.summary || item.notes) && React.createElement('div', { className:'tw-mt-6 tw-space-y-4' },
            item.summary && React.createElement('div', null,
              React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium tw-mb-2' }, 'Tóm tắt nội dung'),
              React.createElement('div', { className:'tw-text-slate-900 tw-text-sm tw-bg-slate-50 tw-p-3 tw-rounded-lg tw-border' }, item.summary)
            ),
            item.notes && React.createElement('div', null,
              React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium tw-mb-2' }, 'Ghi chú'),
              React.createElement('div', { className:'tw-text-slate-900 tw-text-sm tw-bg-slate-50 tw-p-3 tw-rounded-lg tw-border' }, item.notes)
            )
          ),
        item.attachments && item.attachments.length ? React.createElement('div', { className:'tw-px-5 tw-pb-4' },
          React.createElement('div', { className:'tw-text-sm tw-text-slate-500 tw-font-medium tw-mb-3' }, `Tệp đính kèm (${item.attachments.length})`),
          React.createElement('div', { className:'tw-grid tw-gap-2' }, item.attachments.map(f => React.createElement('div', { key:f.id, className:'tw-flex tw-items-center tw-gap-3 tw-p-3 tw-bg-slate-50 tw-rounded-lg tw-border tw-border-slate-200' },
            React.createElement('i', { className:'fas fa-file-alt tw-text-slate-500' }),
            React.createElement('div', { className:'tw-flex-1 tw-min-w-0' },
              React.createElement('div', { className:'tw-text-sm tw-font-medium tw-text-slate-900 tw-truncate' }, f.name),
              f.sizeKB && React.createElement('div', { className:'tw-text-xs tw-text-slate-500' }, f.sizeKB + ' KB')
            ),
            React.createElement('a', { href:f.data, download:f.name, className:'tw-text-blue-600 hover:tw-text-blue-800 tw-text-sm tw-font-medium', title:'Tải xuống '+f.name }, 
              React.createElement('i', { className:'fas fa-download tw-mr-1' }), 'Tải'
            )
          )))
        ) : null,
        React.createElement('div', { className:'tw-px-5 tw-py-3 tw-border-t tw-border-slate-200 dark:tw-border-slate-700 tw-flex tw-justify-end tw-gap-2' },
          React.createElement('button', { className:'tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300 hover:tw-bg-slate-50', onClick:onClose }, 'Đóng')
        )
        )
      )
    );
  };

  // Modal thêm / sửa văn bản
  const AddDocModal = ({ open, onClose, onSave, defaults, category }) => {
    const canCreateDoc = (window.storageManager?.can?.('create','document') !== false);
    const [form, setForm] = React.useState(() => defaults || { 
      title:'', 
      number:'', 
      agency:'', 
      issued:'', 
      effectiveDate:'',
      type:'', 
      status:'active', 
      signer:'',
      summary:'',
      notes:'',
      attachments:[] 
    });
    const [uploading, setUploading] = React.useState(false);
    const fileInputRef = React.useRef(null);
    const dialogRef = React.useRef(null);
    React.useEffect(()=>{ if(open) setForm(defaults || { 
      title:'', 
      number:'', 
      agency:'', 
      issued:'', 
      effectiveDate:'',
      type:'', 
      status:'active', 
      signer:'',
      summary:'',
      notes:'',
      attachments:[] 
    }); }, [open, defaults]);
    React.useEffect(()=>{
      if(!open) return;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const esc = (e)=> { if(e.key==='Escape') onClose(); };
      window.addEventListener('keydown', esc);
      setTimeout(()=>{ try{ dialogRef.current && dialogRef.current.focus(); }catch{} }, 30);
      return ()=> { document.body.style.overflow = prevOverflow; window.removeEventListener('keydown', esc); };
    }, [open, onClose]);
    if (!open) return null;

    const pickFiles = (e) => {
      const files = Array.from(e.target.files||[]);
      if (!files.length) return;
      setUploading(true);
      Promise.all(files.map(f=> new Promise(res=>{ const r=new FileReader(); r.onload=()=>res({ id: 'att_'+Date.now()+Math.random().toString(36).slice(2), name:f.name, type:f.type, size:f.size, sizeKB: Math.round(f.size/1024), data:r.result }); r.readAsDataURL(f);}))).then(list=>{
        setForm(prev => ({ ...prev, attachments:[...prev.attachments, ...list] }));
      }).finally(()=>{ setUploading(false); if(fileInputRef.current) fileInputRef.current.value=''; });
    };
    const removeAttachment = (id) => setForm(p=>({ ...p, attachments: p.attachments.filter(a=>a.id!==id) }));
    const change = (k,v)=> setForm(p=>({ ...p, [k]: v }));
    const submit = (e) => { 
      e.preventDefault();
      if(!canCreateDoc){ alert('Bạn không có quyền tạo văn bản (chỉ xem biểu mẫu)'); return; }
      if(!form.title?.trim()){ alert('Vui lòng nhập tiêu đề văn bản'); return; }
      if(!form.number?.trim()){ alert('Vui lòng nhập số hiệu văn bản'); return; }
      if(!form.agency?.trim()){ alert('Vui lòng nhập cơ quan ban hành'); return; }
      onSave(form); 
    };

    const statusOptions = [ ['active','Còn hiệu lực'], ['expiring','Sắp hết hiệu lực'], ['expired','Hết hiệu lực'] ];

    // helper style builders
    const inputBase = {width:'100%',padding:'10px 14px',border:'1px solid #d0d7e2',borderRadius:'8px',fontSize:'14px',outline:'none',background:'#fff',transition:'border-color .18s, box-shadow .18s'};
    const inputStyle = () => inputBase;
    const focusHandler = e => { e.target.style.borderColor='#3b82f6'; e.target.style.boxShadow='0 0 0 3px rgba(59,130,246,.3)'; };
    const blurHandler = e => { e.target.style.borderColor='#d0d7e2'; e.target.style.boxShadow='none'; };
    const field = (label,name,val,onChange,type='text',placeholder='') => React.createElement('div', null,
      React.createElement('label', { style:{display:'block',fontSize:'12px',fontWeight:600,color:'#475569',marginBottom:'6px'} }, label),
      React.createElement('input', { type, value:val||'', onChange:e=>onChange(e.target.value), style:inputStyle(), onFocus:focusHandler, onBlur:blurHandler, placeholder })
    );
    const selectField = (label,name,val,onChange,options) => React.createElement('div', null,
      React.createElement('label', { style:{display:'block',fontSize:'12px',fontWeight:600,color:'#475569',marginBottom:'6px'} }, label),
      React.createElement('select', { value:val, onChange:e=>onChange(e.target.value), style:{...inputStyle(),height:'44px'} }, options.map(([v,l])=>React.createElement('option',{key:v,value:v},l)))
    );
    const attachBoxStyle = () => ({border:'1px dashed #d0d7e2',padding:'14px',borderRadius:'10px',display:'flex',flexDirection:'column',gap:'10px',background:'#f8fafc'});
    const fileListStyle = () => ({listStyle:'none',margin:0,padding:0,display:'flex',flexDirection:'column',gap:'4px',maxHeight:'150px',overflow:'auto'});
    const fileItemStyle = () => ({display:'flex',alignItems:'center',gap:'8px',fontSize:'12px',background:'#fff',border:'1px solid #e2e8f0',padding:'4px 8px',borderRadius:'6px'});
    const removeBtnStyle = () => ({background:'#fee2e2',border:'none',color:'#b91c1c',fontSize:'11px',padding:'2px 6px',borderRadius:'4px',cursor:'pointer'});

    const handleChooseFiles = () => {
      if(!fileInputRef.current) return;
      try { fileInputRef.current.click(); }
      catch(err){
        // Fallback: reveal then click
        fileInputRef.current.style.position='static';
        fileInputRef.current.style.left='0';
        fileInputRef.current.style.opacity='0.001';
        fileInputRef.current.click();
      }
    };

    const overlay = React.createElement('div', { className:'modal show', style:{zIndex:5000}, onClick:(e)=>{ if(e.target===e.currentTarget) onClose(); }, role:'dialog','aria-modal':'true' },
      React.createElement('div', { className:'modal-content large', style:{margin:'auto',top:'auto',left:'auto',transform:'none',maxWidth:'800px'} },
        React.createElement('div', { className:'modal-header' },
          React.createElement('h3', { style:{margin:0,fontSize:'18px',fontWeight:600,color:'#1e293b',display:'flex',alignItems:'center',gap:'8px'} }, 
            React.createElement('i', { className:'fas fa-file-alt', style:{color:'#3b82f6'} }),
            'Thêm văn bản '+(category==='legal'?'pháp luật': category==='conclusions'?'kết luận điều tra': category==='drafts'?'dự thảo':'quy định khác')
          ),
          React.createElement('button', { type:'button', className:'modal-close', onClick:onClose, 'aria-label':'Đóng', style:{background:'none',border:'none',fontSize:'24px',cursor:'pointer',color:'#64748b'} }, '×')
        ),
        React.createElement('div', { className:'modal-body', style:{padding:'24px 32px'} },
          React.createElement('form', { ref:dialogRef, onSubmit:submit, style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:'20px 28px',maxHeight:'68vh',overflowY:'auto'} },
            React.createElement('div', { style:{gridColumn:'1 / -1'} },
              React.createElement('label', { style:{display:'block',fontSize:'12px',fontWeight:600,color:'#475569',marginBottom:'6px'} }, 'Tiêu đề văn bản *'),
              React.createElement('input', { type:'text', required:true, value:form.title, onChange:e=>change('title',e.target.value), style:inputStyle(), placeholder:'Nhập tiêu đề đầy đủ của văn bản...' })
            ),
            field('Số hiệu','number',form.number,v=>change('number',v),'text','Ví dụ: 104/2025/NĐ-CP'),
            field('Cơ quan ban hành','agency',form.agency,v=>change('agency',v),'text','Ví dụ: Chính phủ, Bộ Tài chính'),
            field('Ngày ban hành','issued',form.issued,v=>change('issued',v),'date'),
            field('Ngày có hiệu lực','effectiveDate',form.effectiveDate,v=>change('effectiveDate',v),'date'),
            field('Loại văn bản','type',form.type,v=>change('type',v),'text','Ví dụ: Nghị định, Thông tư, Quyết định'),
            selectField('Trạng thái hiệu lực','status',form.status,v=>change('status',v),statusOptions),
            field('Người ký','signer',form.signer,v=>change('signer',v),'text','Ví dụ: Thủ tướng, Bộ trưởng'),
            React.createElement('div', { style:{gridColumn:'1 / -1'} },
              React.createElement('label', { style:{display:'block',fontSize:'12px',fontWeight:600,color:'#475569',marginBottom:'6px'} }, 'Tóm tắt nội dung'),
              React.createElement('textarea', { 
                value:form.summary||'', 
                onChange:e=>change('summary',e.target.value), 
                style:{...inputStyle(),minHeight:'80px',resize:'vertical'}, 
                placeholder:'Tóm tắt ngắn gọn nội dung chính của văn bản...',
                onFocus:focusHandler, 
                onBlur:blurHandler 
              })
            ),
            React.createElement('div', { style:{gridColumn:'1 / -1'} },
              React.createElement('label', { style:{display:'block',fontSize:'12px',fontWeight:600,color:'#475569',marginBottom:'6px'} }, 'Ghi chú'),
              React.createElement('textarea', { 
                value:form.notes||'', 
                onChange:e=>change('notes',e.target.value), 
                style:{...inputStyle(),minHeight:'60px',resize:'vertical'}, 
                placeholder:'Ghi chú thêm, văn bản liên quan, v.v...',
                onFocus:focusHandler, 
                onBlur:blurHandler 
              })
            ),
            React.createElement('div', { style:{gridColumn:'1 / -1'} },
              React.createElement('label', { style:{display:'block',fontSize:'12px',fontWeight:600,color:'#475569',marginBottom:'6px'} }, 'Tệp đính kèm'),
              React.createElement('div', { style:attachBoxStyle() },
                React.createElement('div', { style:{display:'flex',gap:'10px',alignItems:'center',flexWrap:'wrap',position:'relative'} },
                  React.createElement('label', { style:{position:'relative'} },
                    React.createElement('span', { className:'btn btn-secondary', style:{padding:'8px 16px',fontSize:'13px',display:'inline-flex',alignItems:'center',gap:'6px',cursor:'pointer'} }, 
                      React.createElement('i', { className:'fas fa-paperclip' }),
                      uploading?'Đang xử lý...':'Chọn tệp đính kèm'
                    ),
                    React.createElement('input', { ref:fileInputRef, type:'file', multiple:true, accept:'.pdf,.doc,.docx,.zip,.rar,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip,application/x-rar-compressed', onChange:pickFiles, style:{position:'absolute',inset:0,opacity:0,cursor:'pointer'}, id:'legalDocFilesInput2' })
                  ),
                  React.createElement('span', { style:{fontSize:'12px',color:'#64748b'} }, 'Hỗ trợ: PDF, DOC, DOCX, ZIP, RAR (tối đa 10MB/tệp)')
                ),
                form.attachments && form.attachments.length ? React.createElement('ul', { style:fileListStyle() }, form.attachments.map(f => React.createElement('li', { key:f.id, style:fileItemStyle() },
                  React.createElement('span', { style:{flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'} }, f.name),
                  React.createElement('button', { type:'button', onClick:()=>removeAttachment(f.id), style:removeBtnStyle() }, 'X')
                ))) : React.createElement('div', { style:{fontSize:'12px',color:'#64748b'} }, 'Chưa có tệp nào')
              )
            ),
            React.createElement('div', { style:{gridColumn:'1 / -1',display:'flex',justifyContent:'space-between',alignItems:'center',gap:'12px',marginTop:'8px',paddingTop:'16px',borderTop:'1px solid #e2e8f0'} },
              React.createElement('div', { style:{fontSize:'12px',color:'#64748b'} }, 
                '* Trường bắt buộc'
              ),
              React.createElement('div', { style:{display:'flex',gap:'12px'} },
                React.createElement('button', { type:'button', className:'btn btn-secondary', onClick:onClose, style:{padding:'10px 20px'} }, 'Hủy'),
                React.createElement('button', { type:'submit', className:'btn btn-primary', disabled:!canCreateDoc, title: !canCreateDoc ? 'Bạn không có quyền lưu (chỉ xem)' : 'Lưu văn bản', style:{padding:'10px 20px',display:'flex',alignItems:'center',gap:'6px',opacity:!canCreateDoc?0.6:1,cursor:!canCreateDoc?'not-allowed':'pointer'} }, 
                  React.createElement('i', { className:'fas fa-save' }),
                  'Lưu văn bản'
                )
              )
            )
          )
        )
      )
    );
    // (Old Tailwind modal content removed; replaced by unified modal system above)
    return (window.ReactDOM && window.ReactDOM.createPortal) ? window.ReactDOM.createPortal(overlay, document.body) : overlay;
  };

  // Activity log removed from main view per request

  function LegalDocsView(){
    // theme
    const [dark, setDark] = useState(localStorage.getItem('ld.dark') === '1');
    const toggleDark = () => { const v = !dark; setDark(v); try{ localStorage.setItem('ld.dark', v?'1':'0'); }catch{} };

    // data and state
  const user = (window.storageManager?.getCurrentUser?.()) || { fullName: 'Trần Văn Lộc' };
  const canCreate = (window.storageManager?.can?.('create','document') !== false); // dynamic permission (always open even if false)
    const [category, setCategory] = useState('legal');
    const [data, setData] = useState(()=>{
      try{
        const raw = localStorage.getItem('legalDocs.data');
        if(raw){ const parsed = JSON.parse(raw); return { ...SAMPLE, ...parsed }; }
      }catch(e){ console.warn('Load legalDocs.data error', e); }
      return SAMPLE;
    });
    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState({ from:'', to:'', type:'', agency:'', status:'' });
  const [columns, setColumns] = useState({ title:true, number:true, agency:true, issued:true, status:false });
    const [detail, setDetail] = useState(null);
    const allRows = data[category] || [];

    const types = useMemo(() => Array.from(new Set(allRows.map(r=>r.type))).filter(Boolean), [allRows]);
    const agencies = useMemo(() => Array.from(new Set(allRows.map(r=>r.agency))).filter(Boolean), [allRows]);

    const filtered = useMemo(() => {
      const term = search.trim().toLowerCase();
      const from = filters.from ? new Date(filters.from) : null;
      const to = filters.to ? new Date(filters.to) : null;
      return allRows.filter(r => {
        if (term && !(String(r.title).toLowerCase().includes(term) || String(r.number).toLowerCase().includes(term) || String(r.agency).toLowerCase().includes(term))) return false;
        const issued = r.issued ? new Date(r.issued) : null;
        if (from && issued && issued < from) return false;
        if (to && issued && issued > to) return false;
        if (filters.type && r.type !== filters.type) return false;
        if (filters.agency && r.agency !== filters.agency) return false;
        if (filters.status && r.status !== filters.status) return false;
        return true;
      });
    }, [allRows, search, filters]);

    // notification count (this month)
    const now = new Date();
    const newThisMonth = filtered.filter(r => { try{ const d=new Date(r.issued); return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear(); }catch{return false;} }).length;

    // pagination
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const paged = useMemo(() => {
      if (pageSize === 'all') return filtered;
      const start = (page-1)*pageSize; return filtered.slice(start, start+pageSize);
    }, [filtered, page, pageSize]);

    // actions
    const onDownload = (r) => alert('Đang tải ' + r.number);
    const onView = (r) => setDetail(r);
    const [adding, setAdding] = useState(false);
  const onAddNew = () => { setAdding(true); }; // mở modal luôn, quyền kiểm tra ở nút Lưu
    const persist = (next)=>{
      try { localStorage.setItem('legalDocs.data', JSON.stringify(next)); } catch(e){ console.warn('Persist legalDocs.data error', e); }
    };
    const saveNewDoc = (doc) => {
      const item = { id: Date.now(), ...doc, updatedBy: user.fullName||'User', updatedAt: new Date().toISOString() };
      setData(prev => { const next = { ...prev, [category]: [item, ...prev[category]] }; persist(next); return next; });
      setAdding(false);
      setDetail(item); // mở luôn chi tiết
    };
    // persist when data changes (in case of future edits/deletes)
    React.useEffect(()=>{ persist(data); }, [data]);
    const onExcel = () => alert('Xuất Excel (mô phỏng)');
    const onPdf = () => alert('Xuất PDF (mô phỏng)');
    const onPrint = () => window.print();
  // Edit/Xóa không yêu cầu trong phạm vi này nên tạm ẩn khỏi giao diện

    // activity log (from data)
  // activity removed

    // reset page when filters change
    React.useEffect(()=>{ setPage(1); }, [search, JSON.stringify(filters), category]);

    return React.createElement('div', { className:`tw-font-sans ${dark?'dark':''}` },
      React.createElement('div', { className:'tw-bg-white tw-text-slate-800 tw-rounded-xl tw-border tw-border-slate-200 tw-shadow-sm' },
  React.createElement(CategoryTabs, { active:category, onChange:setCategory }),
        React.createElement(Toolbar, { search, setSearch, filters, setFilters, types, agencies, onAdd:onAddNew, onExcel, onPdf, onPrint, columns, setColumns })
      ),
      React.createElement('div', { className:'tw-mt-2' },
  React.createElement(Table, { rows:paged, columns, onView, onDownload:onDownload }),
        React.createElement(Pagination, { page, pageSize, total:filtered.length, setPage, setPageSize })
      ),
  React.createElement(DetailsModal, { item:detail, onClose:()=>setDetail(null) }),
  React.createElement(AddDocModal, { open:adding, onClose:()=>setAdding(false), onSave:saveNewDoc, category })
    );
  }

  let __LEGAL_DOCS_MOUNT__ = null;
  function mountInto(target){
    const host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) return null;
    try {
      // If previously mounted but host element changed (e.g., tab system replaced DOM), unmount & recreate
      if (__LEGAL_DOCS_MOUNT__ && __LEGAL_DOCS_MOUNT__.host !== host) {
        try {
          if (__LEGAL_DOCS_MOUNT__.root && __LEGAL_DOCS_MOUNT__.root.unmount) {
            __LEGAL_DOCS_MOUNT__.root.unmount();
          } else if (ReactDOM.unmountComponentAtNode) {
            ReactDOM.unmountComponentAtNode(__LEGAL_DOCS_MOUNT__.host);
          }
        } catch(e){ /* ignore */ }
        __LEGAL_DOCS_MOUNT__ = null;
      }

      // Detect if current host lost React event delegation (its innerHTML was replaced with static markup)
      // We mark active React mount with a data attribute
      const alreadyMarked = host.getAttribute('data-legal-docs-mounted') === '1';

      if (!__LEGAL_DOCS_MOUNT__) {
        if (ReactDOM.createRoot) {
          const root = ReactDOM.createRoot(host);
          root.render(React.createElement(LegalDocsView));
          host.setAttribute('data-legal-docs-mounted','1');
          __LEGAL_DOCS_MOUNT__ = { root, host };
        } else if (ReactDOM.render) {
          ReactDOM.render(React.createElement(LegalDocsView), host);
            host.setAttribute('data-legal-docs-mounted','1');
          __LEGAL_DOCS_MOUNT__ = { legacy:true, host };
        } else {
          throw new Error('ReactDOM không khả dụng');
        }
      } else {
        // Same host reused: always force a re-render to rebind events if tab system manipulated DOM
        if (__LEGAL_DOCS_MOUNT__.root && __LEGAL_DOCS_MOUNT__.root.render) {
          __LEGAL_DOCS_MOUNT__.root.render(React.createElement(LegalDocsView));
        } else if (ReactDOM.render) {
          ReactDOM.render(React.createElement(LegalDocsView), host);
        }
        host.setAttribute('data-legal-docs-mounted','1');
      }
      return __LEGAL_DOCS_MOUNT__;
    } catch (err) {
      console.error('LegalDocsModule mount error:', err);
      host.innerHTML = '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;color:#0f172a">'+
        '<div style="font-weight:700;margin-bottom:6px">Không thể tải module Văn bản pháp lý</div>'+
        '<div style="color:#64748b;font-size:14px">'+ (err && err.message ? err.message : 'Lỗi không xác định') +'</div>'+
      '</div>';
      return null;
    }
  }
  window.LegalDocsModule = { 
    renderInto: mountInto,
    refresh: ()=>{ if (__LEGAL_DOCS_MOUNT__ && __LEGAL_DOCS_MOUNT__.host) { mountInto(__LEGAL_DOCS_MOUNT__.host); } }
  };
})();
