(function(){
  if (!window.React || !window.ReactDOM || !React.createElement) {
    console.warn('React runtime missing core APIs; skip exams module');
    return;
  }
  // ---- Version marker (update this to bust SW / cache) ----
  const EXAMS_VERSION = '2025-08-22-03';
  try { console.log('%c[ExamsModule] Version '+EXAMS_VERSION,'color:#2563eb;font-weight:600'); } catch{}
  // Expose version for external checks
  window.ExamsModuleVersion = EXAMS_VERSION;
  // Helper to aggressively clear SW + Cache storage then reload
  window.__reloadExamsModule = async function(){
    try{
      if('serviceWorker' in navigator){
        const regs = await navigator.serviceWorker.getRegistrations();
        for(const r of regs){ try{ await r.unregister(); }catch{} }
      }
      if(window.caches){
        const keys = await caches.keys();
        for(const k of keys){ try{ await caches.delete(k); }catch{} }
      }
      // Optional: clear versioned local flags
      try{ localStorage.removeItem('ex.tab'); }catch{}
      location.reload();
    }catch(err){ alert('Không thể làm mới cache: '+err.message); }
  };
  const { useState, useMemo } = React;
  // Simple Error Boundary to avoid blank screen on runtime errors
  class ErrorBoundary extends React.Component {
    constructor(props){ super(props); this.state={ hasError:false, error:null }; }
    static getDerivedStateFromError(error){ return { hasError:true, error }; }
    componentDidCatch(error, info){ console.error('Exams ErrorBoundary:', error, info); }
    render(){
      if(this.state.hasError){
        const msg = this.state.error && (this.state.error.message || String(this.state.error));
        return React.createElement('div',{className:'tw-font-sans tw-p-5'},
          React.createElement('div',{className:'tw-bg-white tw-border tw-border-slate-200 tw-rounded-xl tw-shadow-sm tw-p-4'},
            React.createElement('div',{className:'tw-font-semibold tw-text-slate-800 tw-mb-1'},'Không thể hiển thị Khảo thí'),
            React.createElement('div',{className:'tw-text-sm tw-text-slate-600'}, msg||'Đã xảy ra lỗi không xác định.'),
            React.createElement('div',{className:'tw-mt-3'},
              React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:()=>{ try{ this.setState({hasError:false,error:null}); }catch(e){} }}, 'Thử lại'),
              React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200 tw-ml-2', onClick:()=>{ try{ localStorage.removeItem('ex.tab'); location.reload(); }catch(e){} }}, 'Về mặc định')
            )
          )
        );
      }
      return this.props.children;
    }
  }


  const formatVN = (iso) => { if(!iso) return ''; try{ const d=new Date(iso); return d.toLocaleDateString('vi-VN'); }catch{ return iso; } };

  const SAMPLE = {
    plans: [
      { id:1, exam:'Thi cuối kỳ HK1 2025-2026', courseCode:'LAW101', courseName:'Pháp luật đại cương', group:'01', students:120, method:'Trắc nghiệm', status:'prepare', date:'2025-12-20' },
      { id:2, exam:'Thi giữa kỳ HK1 2025-2026', courseCode:'CRIM201', courseName:'Tội phạm học', group:'02', students:75, method:'Tự luận', status:'roomed', date:'2025-11-15' },
      { id:3, exam:'Thi cuối kỳ HK2 2024-2025', courseCode:'PROC310', courseName:'Tố tụng hình sự', group:'01', students:60, method:'Vấn đáp', status:'assigned', date:'2025-06-25' }
    ]
  };

  const StatusBadge = ({ status }) => {
    const map = { prepare:['#eff6ff','#2563eb','Chuẩn bị'], roomed:['#fef3c7','#b45309','Đã xếp phòng'], assigned:['#dcfce7','#047857','Đã phân công'], tested:['#e5e7eb','#374151','Đã thi'], graded:['#ecfccb','#15803d','Đã chấm'] };
    const v = map[status] || map.prepare; const bg=v[0], color=v[1], label=v[2];
    return React.createElement('span',{style:{background:bg,color, padding:'2px 8px', borderRadius:9999, fontSize:12, fontWeight:600}},label);
  };

  // Grading components (top-level)
  const StatCard = ({ label, value, color='#2563eb' }) => (
    React.createElement('div',{style:{background:'#fff',border:'1px solid #e2e8f0',borderRadius:12,padding:'12px 14px',display:'flex',flexDirection:'column',gap:4,minWidth:140}},
      React.createElement('div',{style:{fontSize:12,color:'#64748b'}},label),
      React.createElement('div',{style:{fontWeight:700,color}},String(value))
    )
  );

  const ProgressBar = ({ value }) => (
    React.createElement('div',{style:{height:8,background:'#e5e7eb',borderRadius:9999,overflow:'hidden'}},
      React.createElement('div',{style:{width:`${Math.min(100,Math.max(0,value))}%`,height:'100%',background:'#2563eb'}})
    )
  );

  const GradingStats = ({ grading }) => {
    const total = grading.length || 0;
    const now = new Date();
    const gradingCnt = grading.filter(g=>g.status==='grading').length;
    const doneCnt = grading.filter(g=>g.status==='done').length;
    const overdueCnt = grading.filter(g=> g.deadline && new Date(g.deadline) < now && g.status!=='done' && g.status!=='locked').length;
    return React.createElement('div',{className:'tw-px-5 tw-py-3'},
      React.createElement('div',{className:'tw-flex tw-flex-wrap tw-gap-3'},
        React.createElement(StatCard,{label:'Tổng lớp', value: total, color:'#0f172a'}),
        React.createElement(StatCard,{label:'Đang chấm', value: gradingCnt, color:'#2563eb'}),
        React.createElement(StatCard,{label:'Quá hạn', value: overdueCnt, color:'#b91c1c'}),
        React.createElement(StatCard,{label:'Đã chấm', value: doneCnt, color:'#15803d'})
      )
    );
  };

  const GradingToolbar = ({ onTemplate, onImport, onExport, onAssign, onBackup, onRestore, search, setSearch, filters, setFilters, mode, setMode, finalFilters, setFinalFilters }) => (
    React.createElement('div',{className:'tw-px-5 tw-py-3 tw-space-y-3'},
      React.createElement('div',{className:'tw-flex tw-items-center tw-justify-end tw-gap-2'},
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onTemplate}, React.createElement('i',{className:'fas fa-file-arrow-down tw-mr-1'}),'Tải mẫu Excel'),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onImport}, React.createElement('i',{className:'fas fa-file-import tw-mr-1'}),'Nhập điểm'),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onExport}, React.createElement('i',{className:'fas fa-file-excel tw-mr-1'}),'Xuất điểm'),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onBackup}, React.createElement('i',{className:'fas fa-download tw-mr-1'}),'Sao lưu JSON'),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onRestore}, React.createElement('i',{className:'fas fa-upload tw-mr-1'}),'Phục hồi JSON'),
        React.createElement('button',{className:'tw-inline-flex tw-items-center tw-gap-2 tw-bg-blue-600 tw-text-white tw-text-sm tw-font-medium tw-px-4 tw-py-2 tw-rounded-full', onClick:onAssign}, React.createElement('i',{className:'fas fa-user-plus'}),'Giao nhiệm vụ chấm')
      ),
      React.createElement('div',{className:'tw-relative'},
        React.createElement('input',{className:'tw-w-full tw-pl-10 tw-pr-4 tw-py-2.5 tw-border tw-border-gray-200 tw-rounded-full', placeholder:'Tìm theo học phần / lớp ...', value:search, onChange:e=>setSearch(e.target.value)}),
        React.createElement('i',{className:'fas fa-search tw-absolute tw-left-3.5 tw-top-1/2 -tw-translate-y-1/2 tw-text-slate-400'})
      ),
      React.createElement('div',{className:'tw-flex tw-flex-wrap tw-items-center tw-gap-2'},
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.status||'', onChange:e=>setFilters(f=>({...f,status:e.target.value}))},
          React.createElement('option',{value:''},'Trạng thái chấm'),
          React.createElement('option',{value:'new'},'Chưa nhận'),
          React.createElement('option',{value:'grading'},'Đang chấm'),
          React.createElement('option',{value:'done'},'Đã chấm'),
          React.createElement('option',{value:'locked'},'Đã chốt')
        ),
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.deadline||'', onChange:e=>setFilters(f=>({...f,deadline:e.target.value}))},
          React.createElement('option',{value:''},'Hạn nộp'),
          React.createElement('option',{value:'3d'},'Trong 3 ngày'),
          React.createElement('option',{value:'over'},'Quá hạn')
        ),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300', onClick:()=>{ setSearch(''); setFilters({status:'',deadline:''}); }},'Xóa lọc')
      ),
      React.createElement('div',{className:'tw-flex tw-items-center tw-justify-between tw-flex-wrap tw-gap-2'},
        React.createElement('div',{className:'tw-inline-flex tw-bg-slate-100 tw-rounded-full tw-p-1'},
          React.createElement('button',{
            className:'tw-text-sm tw-px-4 tw-py-1.5 tw-rounded-full '+(mode==='overview'?'tw-bg-white tw-shadow-sm tw-border tw-border-slate-200':'tw-text-slate-700'),
            onClick:()=>setMode && setMode('overview')
          },'Tổng quan'),
          React.createElement('button',{
            className:'tw-text-sm tw-px-4 tw-py-1.5 tw-rounded-full '+(mode==='steps'?'tw-bg-white tw-shadow-sm tw-border tw-border-slate-200':'tw-text-slate-700'),
            onClick:()=>setMode && setMode('steps')
          },'Theo bước')
        ),
        (mode==='steps') && React.createElement('div',{className:'tw-flex tw-items-center tw-gap-2'},
          React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:(finalFilters?.step||''), onChange:e=> setFinalFilters && setFinalFilters(f=>({...f, step:e.target.value}))},
            React.createElement('option',{value:''},'Bước'),
            React.createElement('option',{value:'pending1'},'Chấm lần 1 (chưa xong)'),
            React.createElement('option',{value:'pendingCheck'},'Chấm kiểm tra (chưa xong)')
          ),
          React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:(finalFilters?.overdue||''), onChange:e=> setFinalFilters && setFinalFilters(f=>({...f, overdue:e.target.value}))},
            React.createElement('option',{value:''},'Hạn nộp'),
            React.createElement('option',{value:'over'},'Quá hạn')
          )
        )
      )
    )
  );

  const GradingTable = ({ rows, onImportOne, onView, onPrint, onSort, sortKey, sortDir, onOpenMenu }) => (
    React.createElement('div',{className:'tw-px-5 tw-pb-5'},
      React.createElement('div',{className:'tw-overflow-x-auto tw-rounded-lg tw-shadow-sm tw-border tw-border-gray-200'},
        React.createElement('table',{className:'tw-min-w-full tw-text-sm tw-font-sans tw-bg-white tw-text-slate-800'},
      React.createElement('thead',{className:'tw-bg-slate-50', style:{position:'sticky', top:0, zIndex:1}},
            React.createElement('tr',{className:'tw-text-left'},
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Lớp/nhóm'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Học phần'),
        React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Người chấm'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Số SV'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Ngày nhận'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},
                React.createElement('button',{className:'tw-inline-flex tw-items-center tw-gap-1', onClick:()=>onSort&&onSort('deadline'), title:'Sắp xếp theo hạn nộp'},
                  'Hạn nộp', (sortKey==='deadline'? (sortDir==='asc'?' ▲':' ▼') : '')
                )
              ),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},
                React.createElement('button',{className:'tw-inline-flex tw-items-center tw-gap-1', onClick:()=>onSort&&onSort('progress'), title:'Sắp xếp theo tiến độ'},
                  'Tiến độ', (sortKey==='progress'? (sortDir==='asc'?' ▲':' ▼') : '')
                )
              ),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},
                React.createElement('button',{className:'tw-inline-flex tw-items-center tw-gap-1', onClick:()=>onSort&&onSort('status'), title:'Sắp xếp theo trạng thái'},
                  'Trạng thái', (sortKey==='status'? (sortDir==='asc'?' ▲':' ▼') : '')
                )
              ),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Hành động')
            )
          ),
          React.createElement('tbody',null,
            rows.map(r=>React.createElement('tr',{key:r.id,className:'tw-border-b tw-border-gray-200 hover:tw-bg-slate-50'},
              React.createElement('td',{className:'tw-px-6 tw-py-3'},`${r.group||''}`),
              React.createElement('td',{className:'tw-px-6 tw-py-3'},`${r.courseCode||''} - ${r.courseName||''}`),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.assignedTo||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'},r.students||0),
              React.createElement('td',{className:'tw-px-6 tw-py-3'},r.received?formatVN(r.received):''),
              React.createElement('td',{className:'tw-px-6 tw-py-3',style:{color: (r.deadline && new Date(r.deadline)<new Date() && (r.status!=='done'&&r.status!=='locked'))?'#b91c1c':undefined}}, r.deadline?formatVN(r.deadline):''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'},
                React.createElement('div',{style:{display:'flex',alignItems:'center',gap:8}},
                  React.createElement('span',null, Math.round((r.graded||0)/(r.students||1)*100) + '%'),
                  React.createElement('div',{style:{width:120}}, React.createElement(ProgressBar,{value: ((r.graded||0)/(r.students||1))*100 }))
                )
              ),
              React.createElement('td',{className:'tw-px-6 tw-py-3'},
                React.createElement('span',{style:{background:'#eef2ff',color:'#3730a3',padding:'2px 8px',borderRadius:9999,fontSize:12,fontWeight:600}},
                  r.status==='new'?'Chưa nhận': r.status==='grading'?'Đang chấm': r.status==='done'?'Đã chấm':'Đã chốt')
              ),
              React.createElement('td',{className:'tw-px-6 tw-py-3'},
                React.createElement('button',{className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-slate-100', title:'Hành động', onClick:(e)=> onOpenMenu && onOpenMenu(r, e.currentTarget)}, React.createElement('i',{className:'fas fa-ellipsis-h tw-text-slate-700'}))
              )
            ))
          )
        )
      )
    )
  );

  const MarksDrawer = ({ open, onClose, cls }) => {
    const [items,setItems] = React.useState([]);
    const locked = cls?.status==='locked';
    React.useEffect(()=>{
      if(!open||!cls) return;
      (async()=>{
        const m = (await window.idb?.getAll?.('examMarks'))?.find(x=>x.classId==cls.id);
        setItems(m?.items||[]);
      })();
    },[open,cls]);
    const updateScore=(idx,val)=>{
      if(locked) return;
      setItems(arr=>{
        const cp=arr.slice(); const v = String(val).replace(',', '.');
        const num = v===''? null : (isNaN(parseFloat(v))? cp[idx].score : Math.max(0, Math.min(10, parseFloat(v))) );
        cp[idx]={...cp[idx], score:num}; return cp;
      });
    };
    const save=async()=>{
      if(locked){ alert('Lớp đã chốt điểm.'); return; }
      try{
        await window.idb?.put?.('examMarks', { classId:String(cls.id), items, updatedAt:new Date().toISOString() });
        alert('Đã lưu điểm.');
      }catch(e){ alert('Lỗi lưu: '+e.message); }
    };
    const lockIt = async()=>{
      if(!confirm('Chốt điểm lớp này? Sau khi chốt sẽ không chỉnh sửa.')) return;
      try{
        const old = (await window.idb?.getAll?.('gradingClasses'))?.find(x=>String(x.id)===String(cls.id));
        const rec = { ...(old||{}), status:'locked' };
        await window.idb?.put?.('gradingClasses', rec);
        alert('Đã chốt điểm.');
        onClose();
      }catch(e){ alert('Lỗi chốt điểm: '+e.message); }
    };
    if(!open||!cls) return null;
    return React.createElement('div',{className:'tw-fixed tw-inset-0 tw-bg-black/30 tw-flex tw-justify-end', style:{zIndex:1000}},
      React.createElement('div',{className:'tw-h-full tw-w-[640px] max:tw-w-[95vw] tw-bg-white tw-border-l tw-border-slate-200 tw-shadow-xl tw-flex tw-flex-col'},
        React.createElement('div',{className:'tw-p-4 tw-border-b tw-border-slate-200 tw-flex tw-items-center tw-justify-between'},
          React.createElement('div',null,
            React.createElement('div',{className:'tw-font-semibold'}, `${cls.courseCode||''} - ${cls.courseName||''}`),
            React.createElement('div',{className:'tw-text-sm tw-text-slate-600'}, `Lớp ${cls.group||''} • ${cls.students||0} SV ${locked?'• ĐÃ CHỐT':''}`)
          ),
          React.createElement('div',{className:'tw-flex tw-items-center tw-gap-2'},
            !locked && React.createElement('button',{className:'tw-px-3 tw-py-2 tw-rounded-md tw-bg-emerald-600 tw-text-white', onClick:lockIt}, React.createElement('i',{className:'fas fa-lock tw-mr-1'}),'Chốt điểm'),
            React.createElement('button',{className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-slate-100', onClick:onClose}, React.createElement('i',{className:'fas fa-times'}))
          )
        ),
        React.createElement('div',{className:'tw-p-4 tw-flex-1', style:{overflowY:'auto'}},
          React.createElement('table',{className:'tw-w-full tw-text-sm'},
            React.createElement('thead',{className:'tw-bg-slate-50'},
              React.createElement('tr',null,
                React.createElement('th',{className:'tw-px-3 tw-py-2 tw-text-left'},'MSSV'),
                React.createElement('th',{className:'tw-px-3 tw-py-2 tw-text-left'},'Họ tên'),
                React.createElement('th',{className:'tw-px-3 tw-py-2'},'Điểm (0–10)'),
                React.createElement('th',{className:'tw-px-3 tw-py-2 tw-text-left'},'Ghi chú')
              )
            ),
            React.createElement('tbody',null,
              items.map((it,idx)=>React.createElement('tr',{key:idx,className:'hover:tw-bg-slate-50'},
                React.createElement('td',{className:'tw-px-3 tw-py-2'}, it.studentId||''),
                React.createElement('td',{className:'tw-px-3 tw-py-2'}, it.fullName||''),
                React.createElement('td',{className:'tw-px-3 tw-py-2 tw-text-center'}, React.createElement('input',{disabled:locked, className:'tw-w-24 tw-text-center tw-px-2 tw-py-1 tw-border tw-border-slate-300 tw-rounded-md', value: it.score==null?'':it.score, onChange:e=>updateScore(idx,e.target.value)})),
                React.createElement('td',{className:'tw-px-3 tw-py-2'}, React.createElement('input',{disabled:locked, className:'tw-w-full tw-px-2 tw-py-1 tw-border tw-border-slate-300 tw-rounded-md', value: it.note||'', onChange:e=> setItems(arr=>{ const cp=arr.slice(); cp[idx]={...cp[idx], note:e.target.value}; return cp; }) }))
              ))
            )
          )
        ),
        React.createElement('div',{className:'tw-p-4 tw-border-t tw-border-slate-200 tw-flex tw-justify-end tw-gap-2'},
          React.createElement('button',{className:'tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300', onClick:onClose},'Đóng'),
          !locked && React.createElement('button',{className:'tw-px-3 tw-py-2 tw-rounded-md tw-bg-blue-600 tw-text-white', onClick:save},'Lưu')
        )
      )
    );
  };

  const AssignModal = ({ open, onClose, plans, onConfirm }) => {
    const [selected, setSelected] = React.useState({});
    const [assignee, setAssignee] = React.useState(localStorage.getItem('ex.assignee')||'');
    const [deadline, setDeadline] = React.useState(() => {
      const d = new Date(); d.setDate(d.getDate()+7); return d.toISOString().slice(0,10);
    });
    const [term, setTerm] = React.useState('');
    const [status, setStatus] = React.useState('tested');
    const [query, setQuery] = React.useState('');
    const [qDeb, setQDeb] = React.useState('');
    React.useEffect(()=>{ const t=setTimeout(()=>setQDeb(query.trim().toLowerCase()),250); return ()=>clearTimeout(t); },[query]);
    React.useEffect(()=>{ if(open){ setSelected({}); } },[open]);
    if(!open) return null;
    const options = (plans||[]).filter(p=>{
      if (term && !(p.exam||'').includes(term)) return false;
      if (status==='tested' && !['tested','assigned','graded'].includes(p.status)) return false;
      if (status==='assigned' && !['assigned'].includes(p.status)) return false;
      if (qDeb && !(`${p.courseCode||''} ${p.courseName||''} ${p.group||''}`.toLowerCase().includes(qDeb))) return false;
      return true;
    });
    const toggle = (id)=> setSelected(s=> ({...s, [id]: !s[id]}));
    const allChecked = options.length && options.every(p=>selected[p.id]);
    const checkAll = ()=>{
      if(allChecked){ setSelected({}); }
      else { const o={}; options.forEach(p=>o[p.id]=true); setSelected(o); }
    };
    return React.createElement('div',{className:'tw-fixed tw-inset-0 tw-bg-black/30 tw-flex tw-items-center tw-justify-center', style:{zIndex:1000}},
      React.createElement('div',{className:'tw-bg-white tw-rounded-xl tw-shadow-lg tw-border tw-border-slate-200 tw-w-[720px] max:tw-w-[95vw]'},
        React.createElement('div',{className:'tw-p-4 tw-border-b tw-border-slate-200 tw-flex tw-justify-between tw-items-center'},
          React.createElement('div',{className:'tw-font-semibold'},'Giao nhiệm vụ chấm'),
          React.createElement('button',{onClick:onClose,className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-slate-100'},React.createElement('i',{className:'fas fa-times'}))
        ),
        React.createElement('div',{className:'tw-p-4 tw-space-y-3', style:{maxHeight:'60vh', overflowY:'auto'}},
          React.createElement('div',{className:'tw-text-sm tw-text-slate-600'},'Chọn lớp từ Kế hoạch kỳ thi để giao nhiệm vụ chấm.'),
          React.createElement('div',{className:'tw-flex tw-flex-wrap tw-gap-2'},
            React.createElement('div',{className:'tw-flex tw-gap-2 tw-items-center'},
              React.createElement('label',{className:'tw-text-sm'},'Người chấm'),
              React.createElement('input',{className:'tw-w-56 tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:assignee, onChange:e=>{ setAssignee(e.target.value); localStorage.setItem('ex.assignee', e.target.value); }, placeholder:'VD: ThS. Nguyễn Văn A'})
            ),
            React.createElement('div',{className:'tw-flex tw-gap-2 tw-items-center'},
              React.createElement('label',{className:'tw-text-sm'},'Hạn nộp'),
              React.createElement('input',{type:'date', className:'tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:deadline, onChange:e=>setDeadline(e.target.value)})
            ),
            React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md tw-text-sm', value:term, onChange:e=>setTerm(e.target.value)},
              React.createElement('option',{value:''},'Tất cả học kỳ'),
              React.createElement('option',{value:'HK1 2025-2026'},'HK1 2025-2026'),
              React.createElement('option',{value:'HK2 2024-2025'},'HK2 2024-2025')
            ),
            React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md tw-text-sm', value:status, onChange:e=>setStatus(e.target.value)},
              React.createElement('option',{value:'tested'},'Đã thi/đã phân công'),
              React.createElement('option',{value:'assigned'},'Chỉ "Đã phân công"')
            ),
            React.createElement('div',{className:'tw-relative'},
              React.createElement('input',{className:'tw-pl-9 tw-pr-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md tw-text-sm', value:query, onChange:e=>setQuery(e.target.value), placeholder:'Tìm mã/tên học phần, nhóm'}),
              React.createElement('i',{className:'fas fa-search tw-absolute tw-left-2.5 tw-top-1/2 -tw-translate-y-1/2 tw-text-slate-400'})
            )
          ),
          React.createElement('div',{className:'tw-flex tw-items-center tw-justify-between tw-mt-2'},
            React.createElement('div',{className:'tw-text-sm tw-font-medium'},'Danh sách lớp'),
            React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-1.5 tw-rounded-md tw-border tw-border-slate-300', onClick:checkAll}, allChecked?'Bỏ chọn tất cả':'Chọn tất cả')
          ),
          React.createElement('div',{className:'tw-border tw-border-slate-200 tw-rounded-md'},
            React.createElement('table',{className:'tw-w-full tw-text-sm'},
              React.createElement('thead',{className:'tw-bg-slate-50'},
                React.createElement('tr',null,
                  React.createElement('th',{className:'tw-px-3 tw-py-2'},'#'),
                  React.createElement('th',{className:'tw-px-3 tw-py-2 tw-text-left'},'Học phần'),
                  React.createElement('th',{className:'tw-px-3 tw-py-2'},'Nhóm'),
                  React.createElement('th',{className:'tw-px-3 tw-py-2'},'Số SV'),
                  React.createElement('th',{className:'tw-px-3 tw-py-2'},'Trạng thái')
                )
              ),
              React.createElement('tbody',null,
                options.map(p=>React.createElement('tr',{key:p.id,className:'hover:tw-bg-slate-50'},
                  React.createElement('td',{className:'tw-px-3 tw-py-2'}, React.createElement('input',{type:'checkbox', checked:!!selected[p.id], onChange:()=>toggle(p.id)})),
                  React.createElement('td',{className:'tw-px-3 tw-py-2'}, `${p.courseCode} - ${p.courseName}`),
                  React.createElement('td',{className:'tw-px-3 tw-py-2 tw-text-center'}, p.group||''),
                  React.createElement('td',{className:'tw-px-3 tw-py-2 tw-text-center'}, p.students||0),
                  React.createElement('td',{className:'tw-px-3 tw-py-2'}, p.status||'')
                ))
              )
            )
          )
        ),
        React.createElement('div',{className:'tw-p-4 tw-border-t tw-border-slate-200 tw-flex tw-justify-end tw-gap-2'},
          React.createElement('button',{className:'tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300', onClick:onClose},'Hủy'),
          React.createElement('button',{className:'tw-px-3 tw-py-2 tw-rounded-md tw-bg-blue-600 tw-text-white', onClick:()=>{
            const ids = Object.keys(selected).filter(k=>selected[k]);
            if(!ids.length){ alert('Chọn ít nhất 1 lớp.'); return; }
            if(!deadline){ alert('Chọn hạn nộp.'); return; }
            onConfirm({ ids, assignee, deadline });
          }},'Giao nhiệm vụ')
        )
      )
    );
  };

  // Redesigned 3-tab navigation per new specification
  const Tabs = ({ active, onChange }) => {
    const tabs = [
      {key:'plans', label:'Kế hoạch Khảo thí'},
      {key:'schedule', label:'Lịch thi & Phân công'},
      {key:'grading', label:'Chấm thi & Nhập điểm'}
    ];
    return React.createElement('div',{className:'tw-px-5 tw-pt-3 tw-pb-3 tw-border-b tw-border-slate-200', role:'tablist'},
      React.createElement('div',{className:'tw-flex tw-gap-2 tw-flex-wrap'},
        tabs.map(t=>React.createElement('button',{
          key:t.key, role:'tab', 'aria-selected': active===t.key, onClick:()=>onChange(t.key),
          className:'tw-text-sm tw-px-4 tw-py-2 tw-font-medium tw-border-b-2 '+(active===t.key?'tw-border-blue-600 tw-text-blue-600':'tw-border-transparent tw-text-slate-700 hover:tw-text-blue-600 hover:tw-border-slate-200')
        },t.label))
      )
    );
  };

  const ExportDropdown = ({ onExcel, onPrint }) => {
    const [open,setOpen] = useState(false);
    return React.createElement('div',{className:'tw-relative'},
      React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:()=>setOpen(o=>!o)},
        React.createElement('i',{className:'fas fa-file-export tw-mr-1'}),'Xuất/In'),
      open && React.createElement('div',{className:'tw-absolute tw-right-0 tw-mt-2 tw-bg-white tw-rounded-md tw-shadow-sm tw-border tw-border-slate-200 tw-w-40 z-[10]'},
        React.createElement('button',{className:'tw-w-full tw-text-left tw-px-3 tw-py-2 hover:tw-bg-slate-50', onClick:()=>{setOpen(false); onExcel();}}, React.createElement('i',{className:'fas fa-file-excel tw-mr-2'}),'Xuất Excel'),
        React.createElement('button',{className:'tw-w-full tw-text-left tw-px-3 tw-py-2 hover:tw-bg-slate-50', onClick:()=>{setOpen(false); onPrint();}}, React.createElement('i',{className:'fas fa-print tw-mr-2'}),'In')
      )
    );
  };

  // ========== Invigilation (Phân công coi thi) ==========
  const InvStatusBadge = ({ status }) => {
    const map = {
      draft: ['#e5e7eb', '#374151', 'Nháp'],
      assigned: ['#dbeafe', '#1d4ed8', 'Đã phân công'],
      done: ['#dcfce7', '#047857', 'Đã coi']
    };
    const v = map[status] || map.draft; const bg=v[0], color=v[1], label=v[2];
    return React.createElement('span',{style:{background:bg,color, padding:'2px 8px', borderRadius:9999, fontSize:12, fontWeight:600}},label);
  };

  // Tag for exam plan statuses with new color scheme
  const PlanStatusTag = ({ status }) => {
    const map = {
      prepare: ['#e5e7eb','#374151','Mới tạo'],
      roomed: ['#dbeafe','#1d4ed8','Đã xếp phòng'],
      assigned: ['#ffedd5','#c2410c','Đã phân công'],
      tested: ['#ede9fe','#6d28d9','Đã thi xong'],
      graded: ['#dcfce7','#047857','Hoàn tất']
    };
    const v = map[status] || map.prepare; return React.createElement('span',{style:{background:v[0],color:v[1],padding:'2px 10px',borderRadius:9999,fontSize:12,fontWeight:600}},v[2]);
  };

  const PaperStatusTag = ({ status }) => {
    const map = { pending:['#fee2e2','#b91c1c','Chưa nộp'], submitted:['#dcfce7','#047857','Đã nộp'] };
    const v = map[status] || map.pending; return React.createElement('span',{style:{background:v[0],color:v[1],padding:'2px 8px',borderRadius:9999,fontSize:12,fontWeight:600}}, v[2]);
  };

  // Simple steps progress bar for grading
  const StepsProgress = ({ steps=[], onToggle }) => {
    const labels = ['Nhận bài','Chấm lần 1','Chấm kiểm tra','Nhập điểm file','Vào điểm hệ thống','Hoàn tất'];
    return React.createElement('div',{className:'tw-flex tw-items-center tw-flex-wrap tw-gap-2'},
      labels.map((lb,idx)=>{
        const done = steps[idx];
        return React.createElement('button',{
          key:idx,
          onClick:()=> onToggle && onToggle(idx),
          title: lb,
          className:'tw-text-xs tw-font-medium tw-px-2 tw-py-1 tw-rounded-full '+(done? 'tw-bg-blue-600 tw-text-white':'tw-bg-slate-100 tw-text-slate-600 hover:tw-bg-slate-200')
        }, (idx+1));
      })
    );
  };

  const InvToolbar = ({ onTemplate, onImport, onExport, onAdd, search, setSearch, filters, setFilters }) => (
    React.createElement('div',{className:'tw-px-5 tw-py-3 tw-space-y-3'},
      React.createElement('div',{className:'tw-flex tw-items-center tw-justify-end tw-gap-2'},
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onTemplate}, React.createElement('i',{className:'fas fa-file-arrow-down tw-mr-1'}),'Tải mẫu Excel'),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onImport}, React.createElement('i',{className:'fas fa-file-import tw-mr-1'}),'Nhập Excel'),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onExport}, React.createElement('i',{className:'fas fa-file-excel tw-mr-1'}),'Xuất Excel'),
        React.createElement('button',{className:'tw-inline-flex tw-items-center tw-gap-2 tw-bg-blue-600 tw-text-white tw-text-sm tw-font-medium tw-px-4 tw-py-2 tw-rounded-full', onClick:onAdd}, React.createElement('i',{className:'fas fa-user-plus'}),'Phân công thủ công')
      ),
      React.createElement('div',{className:'tw-relative'},
        React.createElement('input',{className:'tw-w-full tw-pl-10 tw-pr-4 tw-py-2.5 tw-border tw-border-gray-200 tw-rounded-full', placeholder:'Tìm theo học phần / lớp / giám thị ...', value:search, onChange:e=>setSearch(e.target.value)}),
        React.createElement('i',{className:'fas fa-search tw-absolute tw-left-3.5 tw-top-1/2 -tw-translate-y-1/2 tw-text-slate-400'})
      ),
      React.createElement('div',{className:'tw-flex tw-flex-wrap tw-items-center tw-gap-2'},
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.status||'', onChange:e=>setFilters(f=>({...f, status:e.target.value}))},
          React.createElement('option',{value:''},'Trạng thái'),
          React.createElement('option',{value:'draft'},'Nháp'),
          React.createElement('option',{value:'assigned'},'Đã phân công'),
          React.createElement('option',{value:'done'},'Đã coi')
        ),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300', onClick:()=>{ setSearch(''); setFilters({ status:'' }); }},'Xóa lọc')
      )
    )
  );

  const InvTable = ({ rows, onEdit }) => (
    React.createElement('div',{className:'tw-px-5 tw-pb-5'},
      React.createElement('div',{className:'tw-overflow-x-auto tw-rounded-lg tw-shadow-sm tw-border tw-border-gray-200'},
        React.createElement('table',{className:'tw-min-w-full tw-text-sm tw-font-sans tw-bg-white tw-text-slate-800'},
          React.createElement('thead',{className:'tw-bg-slate-50'},
            React.createElement('tr',{className:'tw-text-left'},
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Kỳ thi'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Học phần'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Nhóm/Lớp'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Ngày thi'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Ca'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Phòng'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Số SV'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Giám thị 1'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Giám thị 2'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Trạng thái'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Hành động')
            )
          ),
          React.createElement('tbody',null,
            rows.map(r=>React.createElement('tr',{key:r.id,className:'tw-border-b tw-border-gray-200 hover:tw-bg-slate-50'},
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.exam||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, `${r.courseCode||''} - ${r.courseName||''}`),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.group||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.date?formatVN(r.date):''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.slot||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.room||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.students||0),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.proctor1||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.proctor2||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, React.createElement(InvStatusBadge,{status:r.status||'draft'})),
              React.createElement('td',{className:'tw-px-6 tw-py-3'},
                React.createElement('button',{className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-slate-100', title:'Sửa', onClick:()=>onEdit&&onEdit(r)}, React.createElement('i',{className:'fas fa-pen tw-text-slate-700'}))
              )
            ))
          )
        )
      )
    )
  );

  const InvDrawer = ({ open, onClose, item, onSave }) => {
    const [form,setForm] = React.useState(item||{});
    React.useEffect(()=>{ setForm(item||{}); },[item,open]);
    if(!open) return null;
    const upd=(k,v)=> setForm(f=>({...f,[k]:v}));
    const save=()=>{
      const rec = { ...form };
      if(!rec.exam || !rec.courseCode || !rec.courseName){ alert('Nhập tối thiểu: Kỳ thi, Mã/Tên học phần.'); return; }
      onSave(rec);
    };
    return React.createElement('div',{className:'tw-fixed tw-inset-0 tw-bg-black/30 tw-flex tw-justify-end', style:{zIndex:1000}},
      React.createElement('div',{className:'tw-h-full tw-w-[720px] max:tw-w-[95vw] tw-bg-white tw-border-l tw-border-slate-200 tw-shadow-xl tw-flex tw-flex-col'},
        React.createElement('div',{className:'tw-p-4 tw-border-b tw-border-slate-200 tw-flex tw-items-center tw-justify-between'},
          React.createElement('div',{className:'tw-font-semibold'}, item?.id?'Sửa phân công coi thi':'Tạo phân công coi thi'),
          React.createElement('button',{className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-slate-100', onClick:onClose}, React.createElement('i',{className:'fas fa-times'}))
        ),
        React.createElement('div',{className:'tw-p-4 tw-space-y-3 tw-overflow-auto'},
          React.createElement('div',{className:'tw-grid tw-grid-cols-2 tw-gap-3'},
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Kỳ thi'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.exam||'', onChange:e=>upd('exam',e.target.value)})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Mã học phần'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.courseCode||'', onChange:e=>upd('courseCode',e.target.value)})
            ),
            React.createElement('div',{className:'tw-col-span-2'},
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Tên học phần'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.courseName||'', onChange:e=>upd('courseName',e.target.value)})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Nhóm/Lớp'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.group||'', onChange:e=>upd('group',e.target.value)})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Số SV'),
              React.createElement('input',{type:'number', min:0, className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.students||0, onChange:e=>upd('students', Number(e.target.value||0))})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Ngày thi'),
              React.createElement('input',{type:'date', className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:(form.date||'').slice(0,10), onChange:e=>upd('date',e.target.value)})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Ca thi'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', placeholder:'Ca 1 / Sáng / 7h30 ...', value:form.slot||'', onChange:e=>upd('slot',e.target.value)})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Phòng'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.room||'', onChange:e=>upd('room',e.target.value)})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Giám thị 1'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.proctor1||'', onChange:e=>upd('proctor1',e.target.value)})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Giám thị 2'),
              React.createElement('input',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.proctor2||'', onChange:e=>upd('proctor2',e.target.value)})
            ),
            React.createElement('div',null,
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Trạng thái'),
              React.createElement('select',{className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.status||'draft', onChange:e=>upd('status',e.target.value)},
                React.createElement('option',{value:'draft'},'Nháp'),
                React.createElement('option',{value:'assigned'},'Đã phân công'),
                React.createElement('option',{value:'done'},'Đã coi')
              )
            ),
            React.createElement('div',{className:'tw-col-span-2'},
              React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Ghi chú'),
              React.createElement('textarea',{rows:3,className:'tw-w-full tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:form.note||'', onChange:e=>upd('note',e.target.value)})
            )
          )
        ),
        React.createElement('div',{className:'tw-p-4 tw-border-t tw-border-slate-200 tw-flex tw-justify-end tw-gap-2'},
          React.createElement('button',{className:'tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300', onClick:onClose},'Hủy'),
          React.createElement('button',{className:'tw-px-3 tw-py-2 tw-rounded-md tw-bg-blue-600 tw-text-white', onClick:save},'Lưu')
        )
      )
    );
  };
  
  // ========== Schedule (Lịch coi thi) - List view with filters + conflicts ==========
  const SchToolbar = ({ filters, setFilters, slotOptions=[] }) => (
    React.createElement('div',{className:'tw-px-5 tw-py-3 tw-space-y-3'},
      React.createElement('div',{className:'tw-flex tw-flex-wrap tw-items-center tw-gap-2'},
        React.createElement('div',{className:'tw-flex tw-items-center tw-gap-2'},
          React.createElement('label',{className:'tw-text-sm tw-text-slate-600'},'Ngày'),
          React.createElement('input',{type:'date', className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md', value:filters.date||'', onChange:e=>setFilters(f=>({...f, date:e.target.value}))})
        ),
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.slot||'', onChange:e=>setFilters(f=>({...f, slot:e.target.value}))},
          React.createElement('option',{value:''},'Ca'),
          slotOptions.map(s=>React.createElement('option',{key:s,value:s},s))
        ),
        React.createElement('input',{placeholder:'Phòng', className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.room||'', onChange:e=>setFilters(f=>({...f, room:e.target.value}))}),
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.status||'', onChange:e=>setFilters(f=>({...f, status:e.target.value}))},
          React.createElement('option',{value:''},'Trạng thái'),
          React.createElement('option',{value:'draft'},'Nháp'),
          React.createElement('option',{value:'assigned'},'Đã phân công'),
          React.createElement('option',{value:'done'},'Đã coi')
        ),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300', onClick:()=> setFilters({ date:'', slot:'', room:'', status:'' })}, 'Xóa lọc')
      )
    )
  );

  const ConflictBadge = ({ reasons }) => {
    if(!reasons || reasons.length===0) return null;
    const title = 'Xung đột: '+reasons.join(', ');
    return React.createElement('span',{title, style:{background:'#fee2e2',color:'#b91c1c', padding:'2px 8px', borderRadius:9999, fontSize:12, fontWeight:700}}, 'Xung đột');
  };

  const SchTable = ({ rows }) => (
    React.createElement('div',{className:'tw-px-5 tw-pb-5'},
      React.createElement('div',{className:'tw-overflow-x-auto tw-rounded-lg tw-shadow-sm tw-border tw-border-gray-200'},
        React.createElement('table',{className:'tw-min-w-full tw-text-sm tw-font-sans tw-bg-white tw-text-slate-800'},
          React.createElement('thead',{className:'tw-bg-slate-50'},
            React.createElement('tr',{className:'tw-text-left'},
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Ngày'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Ca'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Phòng'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Học phần'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Nhóm'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'SV'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Giám thị 1'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Giám thị 2'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Trạng thái'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Cảnh báo')
            )
          ),
          React.createElement('tbody',null,
            rows.map(r=>React.createElement('tr',{key:r.id,className:'tw-border-b tw-border-gray-200 hover:tw-bg-slate-50'},
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.date?formatVN(r.date):''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.slot||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.room||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, `${r.courseCode||''} - ${r.courseName||''}`),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.group||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.students||0),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.proctor1||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.proctor2||''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, React.createElement(InvStatusBadge,{status:r.status||'draft'})),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, React.createElement(ConflictBadge,{reasons:r.conflicts||[]}))
            ))
          )
        )
      )
    )
  );


  const Toolbar = ({ onAdd, onExcel, onTemplate, onImport, onPrint, search, setSearch, filters, setFilters }) => (
    React.createElement('div',{className:'tw-px-5 tw-py-3 tw-space-y-3'},
      React.createElement('div',{className:'tw-flex tw-items-center tw-justify-end tw-gap-2'},
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onTemplate}, React.createElement('i',{className:'fas fa-file-arrow-down tw-mr-1'}),'Tải mẫu Excel'),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:onImport}, React.createElement('i',{className:'fas fa-file-import tw-mr-1'}),'Nhập Excel'),
        React.createElement(ExportDropdown,{onExcel,onPrint}),
  React.createElement('button',{className:'tw-inline-flex tw-items-center tw-gap-2 tw-bg-blue-600 tw-text-white tw-text-sm tw-font-medium tw-px-4 tw-py-2 tw-rounded-full', onClick:onAdd}, React.createElement('i',{className:'fas fa-plus'}),'Tạo kỳ thi'),
  React.createElement('button',{title:'Xóa cache & tải lại module', className:'tw-hidden md:tw-inline-flex tw-items-center tw-gap-1 tw-text-xs tw-font-medium tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:()=> window.__reloadExamsModule && window.__reloadExamsModule()}, React.createElement('i',{className:'fas fa-rotate-right'}),'Làm mới')
      ),
      React.createElement('div',{className:'tw-relative'},
        React.createElement('input',{className:'tw-w-full tw-pl-10 tw-pr-4 tw-py-2.5 tw-border tw-border-gray-200 tw-rounded-full', placeholder:'Tìm theo học phần / lớp ...', value:search, onChange:e=>setSearch(e.target.value)}),
        React.createElement('i',{className:'fas fa-search tw-absolute tw-left-3.5 tw-top-1/2 -tw-translate-y-1/2 tw-text-slate-400'})
      ),
      React.createElement('div',{className:'tw-flex tw-flex-wrap tw-items-center tw-gap-2'},
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.term||'', onChange:e=>setFilters(f=>({...f, term:e.target.value}))},
          React.createElement('option',{value:''},'Học kỳ'),
          React.createElement('option',{value:'HK1 2025-2026'},'HK1 2025-2026'),
          React.createElement('option',{value:'HK2 2024-2025'},'HK2 2024-2025')
        ),
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.dept||'', onChange:e=>setFilters(f=>({...f, dept:e.target.value}))},
          React.createElement('option',{value:''},'Khoa/Bộ môn'),
          ['Luật','Hình sự','Tố tụng','Quản lý'].map(x=> React.createElement('option',{key:x,value:x},x))
        ),
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.method||'', onChange:e=>setFilters(f=>({...f, method:e.target.value}))},
          React.createElement('option',{value:''},'Hình thức thi'),
          ['Trắc nghiệm','Tự luận','Vấn đáp'].map(x=>React.createElement('option',{key:x,value:x},x))
        ),
        React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:filters.status||'', onChange:e=>setFilters(f=>({...f, status:e.target.value}))},
          React.createElement('option',{value:''},'Trạng thái'),
          React.createElement('option',{value:'prepare'},'Chuẩn bị'),
          React.createElement('option',{value:'roomed'},'Đã xếp phòng'),
          React.createElement('option',{value:'assigned'},'Đã phân công'),
          React.createElement('option',{value:'tested'},'Đã thi'),
          React.createElement('option',{value:'graded'},'Đã chấm')
        ),
        React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300', onClick:()=>{ setSearch(''); setFilters({term:'',method:'',status:'',dept:''}); }},'Xóa lọc')
      )
    )
  );

  const PlansTable = ({ rows, onView, onAssign, onPrint, onEditDate }) => (
    React.createElement('div',{className:'tw-px-5 tw-pb-5'},
      React.createElement('div',{className:'tw-overflow-x-auto tw-rounded-lg tw-shadow-sm tw-border tw-border-gray-200'},
        React.createElement('table',{className:'tw-min-w-full tw-text-sm tw-font-sans tw-bg-white tw-text-slate-800'},
          React.createElement('thead',{className:'tw-bg-slate-50'},
            React.createElement('tr',{className:'tw-text-left'},
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Kỳ thi'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Mã HP'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Nhóm'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'SV'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Ngày dự kiến'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Trạng thái'),
              React.createElement('th',{className:'tw-px-6 tw-py-3 tw-font-semibold tw-text-slate-600'},'Hành động')
            )
          ),
          React.createElement('tbody',null,
            rows.map(r=>React.createElement('tr',{key:r.id,className:'tw-border-b tw-border-gray-200 hover:tw-bg-slate-50'},
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.exam),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.courseCode),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.group),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.students),
              React.createElement('td',{className:'tw-px-6 tw-py-3 tw-cursor-pointer', title:'Nhấp để đổi ngày', onClick:()=>onEditDate(r)}, r.date? formatVN(r.date): ''),
              React.createElement('td',{className:'tw-px-6 tw-py-3'}, React.createElement(PlanStatusTag,{status:r.status||'prepare'})),
              React.createElement('td',{className:'tw-px-6 tw-py-3'},
                React.createElement('div',{className:'tw-flex tw-items-center tw-gap-2'},
                  React.createElement('button',{className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-sky-100', title:'Xem', onClick:()=>onView(r)}, React.createElement('i',{className:'fas fa-eye tw-text-sky-700'})),
                  React.createElement('button',{className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-slate-100', title:'Phân công', onClick:()=>onAssign(r)}, React.createElement('i',{className:'fas fa-user-check tw-text-slate-700'})),
                  React.createElement('button',{className:'tw-w-8 tw-h-8 tw-rounded-full tw-bg-slate-100', title:'In', onClick:()=>onPrint(r)}, React.createElement('i',{className:'fas fa-print tw-text-slate-700'}))
                )
              )
            ))
          )
        )
      )
    )
  );

  function ExamsView(){
  const [tab,setTab] = useState(localStorage.getItem('ex.tab')||'plans');
  const [gradingMode,setGradingMode] = useState(localStorage.getItem('ex.gradingMode')||'overview');
  const [scheduleMode,setScheduleMode] = useState('list'); // 'calendar' | 'list'
    React.useEffect(()=>{
  const allowed = ['plans','schedule','grading'];
      // map legacy 'final' to 'grading' in steps mode
      if(tab==='final'){ setTab('grading'); setGradingMode('steps'); localStorage.setItem('ex.gradingMode','steps'); return; }
      if(!allowed.includes(tab)) setTab('plans');
    // eslint-disable-next-line react-hooks/exhaustive-deps
    },[]);
  const [data,setData] = useState(SAMPLE);
  const [grading,setGrading] = useState([]); // classes to grade
  // Yearly schedule + papers tasks
  const [papers,setPapers] = useState([]); // examPapers
  const [yearFilters,setYearFilters] = useState({ q:'', year:'', method:'' });
  const [paperEditing,setPaperEditing] = useState(null);
  const [paperModalOpen,setPaperModalOpen] = useState(false);
  // Final grading tab filters
  const [finalFilters,setFinalFilters] = useState({ q:'', overdue:'', step:'' });
  const [gSort,setGSort] = useState({ key:'deadline', dir:'asc' });
  const [search,setSearch] = useState('');
  const [gSearchDeb, setGSearchDeb] = useState('');
  const [invigs,setInvigs] = useState([]); // invigilation assignments
  const [invSearch,setInvSearch] = useState('');
  const [invFilters,setInvFilters] = useState({ status:'' });
  const [invDrawerOpen,setInvDrawerOpen] = useState(false);
  const [invEditing,setInvEditing] = useState(null);
  const [schFilters,setSchFilters] = useState({ date:'', slot:'', room:'', status:'' });
    const [filters,setFilters] = useState({ term:'', method:'', status:'', dept:'' });
    const [preview,setPreview] = useState(null); // { rows:[], errors:[] }
    const [busy,setBusy] = useState(false);
  const [menuState, setMenuState] = useState({ open:false, x:0, y:0, row:null });
  const [assignOpen, setAssignOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerClass, setDrawerClass] = useState(null);

    // Load from IndexedDB once
  React.useEffect(()=>{
      (async()=>{
        try{
          const stored = await window.idb?.getAll?.('examPlans');
          if (stored && stored.length){
            setData(d=>({...d, plans: stored.sort((a,b)=>b.id-a.id)}));
          }
      const gc = await window.idb?.getAll?.('gradingClasses');
      if (gc && gc.length){ setGrading(gc.map(x=> ({ ...x, steps: x.steps || { round1:{done:false}, check:{done:false}, importFile:{done:false}, inputSystem:{done:false}, deliveredDate:'' } })) ); }
  const iv = await window.idb?.getAll?.('invigilations');
  if (iv && iv.length){ setInvigs(iv.sort((a,b)=> String(b.id).localeCompare(String(a.id)))); }
  // examPapers store (fallback to localStorage)
  try{
    const p = await window.idb?.getAll?.('examPapers');
    if (p && p.length) setPapers(p);
    else {
      const ls = JSON.parse(localStorage.getItem('ex.papers')||'[]'); if (ls.length) setPapers(ls);
    }
  }catch{ const ls = JSON.parse(localStorage.getItem('ex.papers')||'[]'); if (ls.length) setPapers(ls); }
        }catch(err){ console.warn('Load examPlans failed', err); }
      })();
    },[]);

    const rows = data.plans;
  const filtered = useMemo(()=>{
      const term=search.trim().toLowerCase();
      return rows.filter(r=>{
        if (term && !(r.exam.toLowerCase().includes(term) || r.courseCode.toLowerCase().includes(term) || r.courseName.toLowerCase().includes(term))) return false;
        if (filters.method && r.method!==filters.method) return false;
        if (filters.status && r.status!==filters.status) return false;
        if (filters.term && !r.exam.includes(filters.term)) return false;
    if (filters.dept && r.dept!==filters.dept) return false;
        return true;
      });
    },[rows,search,filters]);

  React.useEffect(()=>localStorage.setItem('ex.tab',tab),[tab]);
  React.useEffect(()=>localStorage.setItem('ex.gradingMode', gradingMode),[gradingMode]);
  React.useEffect(()=>{ const t=setTimeout(()=>setGSearchDeb(search),300); return ()=>clearTimeout(t); },[search]);

    // Schedule: derive slot options and conflict flags
    const slotOptions = React.useMemo(()=>{
      const set = new Set(); invigs.forEach(i=>{ if(i.slot) set.add(i.slot); });
      return Array.from(set).sort((a,b)=> String(a).localeCompare(String(b)));
    },[invigs]);

    const scheduleWithConflicts = React.useMemo(()=>{
      // Build indices for conflicts by (date, slot, room) and (date, slot, proctor)
      const roomKey = (r)=> `${(r.date||'').slice(0,10)}|${r.slot||''}|${r.room||''}`;
      const procKey1 = (r)=> `${(r.date||'').slice(0,10)}|${r.slot||''}|${r.proctor1||''}`;
      const procKey2 = (r)=> `${(r.date||'').slice(0,10)}|${r.slot||''}|${r.proctor2||''}`;
      const mapRoom = new Map(), mapP1 = new Map(), mapP2 = new Map();
      invigs.forEach(r=>{
        if(r.room){ const k=roomKey(r); mapRoom.set(k,(mapRoom.get(k)||0)+1); }
        if(r.proctor1){ const k=procKey1(r); mapP1.set(k,(mapP1.get(k)||0)+1); }
        if(r.proctor2){ const k=procKey2(r); mapP2.set(k,(mapP2.get(k)||0)+1); }
      });
      return invigs.map(r=>{
        const reasons=[];
        if(r.room && (mapRoom.get(roomKey(r))||0) > 1) reasons.push('Trùng phòng');
        if(r.proctor1 && (mapP1.get(procKey1(r))||0) > 1) reasons.push('Giám thị 1 bận');
        if(r.proctor2 && (mapP2.get(procKey2(r))||0) > 1) reasons.push('Giám thị 2 bận');
        return { ...r, conflicts: reasons };
      });
    },[invigs]);

    const scheduleFiltered = React.useMemo(()=>{
      const d = schFilters.date; const s = (schFilters.slot||'').toLowerCase();
      const room = (schFilters.room||'').trim().toLowerCase(); const st = schFilters.status||'';
      return scheduleWithConflicts.filter(r=>{
        if(d && (r.date||'').slice(0,10)!==d) return false;
        if(s && String(r.slot||'').toLowerCase()!==s) return false;
        if(room && !String(r.room||'').toLowerCase().includes(room)) return false;
        if(st && (r.status||'')!==st) return false;
        return true;
      }).sort((a,b)=>{
        const da=(a.date||'').slice(0,10).localeCompare((b.date||'').slice(0,10));
        if(da!==0) return da;
        const sa=String(a.slot||'').localeCompare(String(b.slot||'')); if(sa!==0) return sa;
        return String(a.room||'').localeCompare(String(b.room||''));
      });
    },[scheduleWithConflicts, schFilters]);

    const onAdd = ()=> alert('Tạo kỳ thi (demo)');
    const onEditPlanDate = async (plan)=>{
      const val = prompt('Nhập ngày dự kiến (YYYY-MM-DD)', (plan.date||'').slice(0,10));
      if(!val) return;
      try{
        const rec = { ...plan, date: val };
        await window.idb?.put?.('examPlans', rec);
        setData(d=>({...d, plans: d.plans.map(p=> p.id===plan.id? rec : p)}));
      }catch(e){ alert('Lưu ngày lỗi: '+e.message); }
    };
    // Export current filtered rows to Excel
    const onExcel = ()=>{
      try{
        const rows = filtered;
        if (!rows.length) { alert('Không có dữ liệu để xuất.'); return; }
        const mapStatus = s=>({prepare:'Chuẩn bị',roomed:'Đã xếp phòng',assigned:'Đã phân công',tested:'Đã thi',graded:'Đã chấm'})[s]||s;
        const data = rows.map(r=>({
          'Kỳ thi': r.exam,
          'Mã học phần': r.courseCode,
          'Tên học phần': r.courseName,
          'Nhóm': r.group,
          'Số SV': r.students,
          'Hình thức': r.method,
          'Ngày thi': r.date?formatVN(r.date):'',
          'Trạng thái': mapStatus(r.status)
        }));
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Ke hoach ky thi');
        const fileName = 'Ke_hoach_ky_thi.xlsx';
        XLSX.writeFile(wb, fileName);
      }catch(err){ alert('Xuất Excel lỗi: '+err.message); }
    };
  const onPrint = ()=> window.print();
    const onTemplate = ()=>{
      try{
        const headers = ['Exam','CourseCode','CourseName','Group','Students','Method','Date','Status'];
        const example = [
          { Exam:'Thi cuối kỳ HK1 2025-2026', CourseCode:'LAW101', CourseName:'Pháp luật đại cương', Group:'01', Students:120, Method:'Trắc nghiệm', Date:'2025-12-20', Status:'prepare' },
          { Exam:'Thi giữa kỳ HK1 2025-2026', CourseCode:'CRIM201', CourseName:'Tội phạm học', Group:'02', Students:75, Method:'Tự luận', Date:'2025-11-15', Status:'roomed' }
        ];
        const ws = XLSX.utils.json_to_sheet(example, { header: headers });
        // Ensure header order & add a header row even if example empty
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Template');
        XLSX.writeFile(wb, 'Mau_Ke_hoach_ky_thi.xlsx');
      }catch(err){ alert('Tạo mẫu Excel lỗi: '+err.message); }
    };

  // Import Excel flow
    const onImport = async ()=>{
      try{
        const input = document.createElement('input');
        input.type = 'file'; input.accept = '.xlsx,.xls,.csv';
        input.onchange = async () => {
          const file = input.files[0]; if(!file) return;
          const arrayBuffer = await file.arrayBuffer();
          const wb = XLSX.read(arrayBuffer, { type:'array' });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const json = XLSX.utils.sheet_to_json(sheet, { defval:'', raw:false });
          // Expect columns: Exam, CourseCode, CourseName, Group, Students, Method, Date, Status
          const rows = []; const errors = [];
          json.forEach((r,idx)=>{
            const rowNum = idx+2; // considering header at row 1
            const plan = {
              id: Date.now()+idx,
              exam: String(r.Exam||r['Kỳ thi']||'').trim(),
              courseCode: String(r.CourseCode||r['Mã học phần']||'').trim(),
              courseName: String(r.CourseName||r['Tên học phần']||'').trim(),
              group: String(r.Group||r['Nhóm']||r['Lớp']||'').trim(),
              students: Number(r.Students||r['Số SV']||0) || 0,
              method: String(r.Method||r['Hình thức']||'').trim(),
              status: String(r.Status||r['Trạng thái']||'prepare').toLowerCase()||'prepare',
              date: String(r.Date||r['Ngày thi']||'').trim()
            };
            // Basic validations
            const errs=[];
            if(!plan.exam) errs.push('Thiếu Kỳ thi');
            if(!plan.courseCode) errs.push('Thiếu Mã học phần');
            if(!plan.courseName) errs.push('Thiếu Tên học phần');
            if(!plan.group) errs.push('Thiếu Nhóm/Lớp');
            if(!plan.method) errs.push('Thiếu Hình thức');
            if(errs.length){ errors.push({ row:rowNum, errors:errs }); }
            rows.push(plan);
          });
          setPreview({ rows, errors, fileName:file.name });
          // Show global preview modal if available
          const modal = document.getElementById('importPreviewModal');
          const body = document.getElementById('importPreviewBody');
          const btnClose = document.getElementById('importPreviewClose');
          const btnCancel = document.getElementById('importPreviewCancel');
          const btnOk = document.getElementById('importPreviewConfirm');
          if (modal && body && btnClose && btnCancel && btnOk){
            body.innerHTML = '';
            const info = document.createElement('div');
            info.style.marginBottom='8px';
            info.innerHTML = `<strong>File:</strong> ${file.name} — <strong>Dòng:</strong> ${rows.length}`;
            body.appendChild(info);
            if (errors.length){
              const errBox = document.createElement('div');
              errBox.style.color = '#b91c1c'; errBox.style.marginBottom='8px';
              errBox.innerHTML = 'Lỗi dữ liệu: '+errors.map(e=>`[Hàng ${e.row}: ${e.errors.join(', ')}]`).join(' ; ');
              body.appendChild(errBox);
            }
            const table = document.createElement('table');
            table.style.width='100%'; table.style.borderCollapse='collapse';
            table.innerHTML = `<thead><tr>
              <th style="text-align:left;border-bottom:1px solid #e2e8f0;padding:6px 8px">Kỳ thi</th>
              <th style="text-align:left;border-bottom:1px solid #e2e8f0;padding:6px 8px">Học phần</th>
              <th style="text-align:left;border-bottom:1px solid #e2e8f0;padding:6px 8px">Nhóm</th>
              <th style="text-align:right;border-bottom:1px solid #e2e8f0;padding:6px 8px">Số SV</th>
              <th style="text-align:left;border-bottom:1px solid #e2e8f0;padding:6px 8px">Hình thức</th>
              <th style="text-align:left;border-bottom:1px solid #e2e8f0;padding:6px 8px">Ngày</th>
            </tr></thead><tbody>`+
            rows.slice(0,50).map(r=>`<tr>
              <td style="padding:6px 8px;border-bottom:1px solid #f1f5f9">${r.exam}</td>
              <td style="padding:6px 8px;border-bottom:1px solid #f1f5f9">${r.courseCode} - ${r.courseName}</td>
              <td style="padding:6px 8px;border-bottom:1px solid #f1f5f9">${r.group}</td>
              <td style="padding:6px 8px;border-bottom:1px solid #f1f5f9;text-align:right">${r.students}</td>
              <td style="padding:6px 8px;border-bottom:1px solid #f1f5f9">${r.method}</td>
              <td style="padding:6px 8px;border-bottom:1px solid #f1f5f9">${r.date?formatVN(r.date):''}</td>
            </tr>`).join('')+
            '</tbody>';
            body.appendChild(table);

            const open = ()=> modal.style.display='flex';
            const close = ()=> { modal.style.display='none'; };
            btnClose.onclick = close; btnCancel.onclick = close;
            btnOk.onclick = async ()=>{
              try{
                setBusy(true);
                await window.idb?.bulkPut?.('examPlans', rows);
                setData(d=>({...d, plans:[...rows, ...d.plans].sort((a,b)=>b.id-a.id)}));
              } finally { setBusy(false); close(); }
            };
            open();
          } else {
            alert('Xem trước không khả dụng, sẽ lưu trực tiếp '+rows.length+' bản ghi.');
            await window.idb?.bulkPut?.('examPlans', rows);
            setData(d=>({...d, plans:[...rows, ...d.plans]}));
          }
        };
        input.click();
      }catch(err){ alert('Không thể đọc file: '+err.message); }
    };

    // ===== Invigilation: template/import/export =====
    const invTemplate = ()=>{
      try{
        const ws = XLSX.utils.aoa_to_sheet([[ 'Id','Exam','CourseCode','CourseName','Group','Date','Slot','Room','Students','Proctor1','Proctor2','Status','Note' ],
          [ 'iv-001','Thi cuối kỳ HK1 2025-2026','LAW101','Pháp luật đại cương','01','2025-12-20','Sáng','P.A101',120,'ThS. Nguyễn A','ThS. Trần B','assigned','' ]
        ]);
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Template');
        XLSX.writeFile(wb, 'Mau_Phan_cong_coi_thi.xlsx');
      }catch(e){ alert('Lỗi tạo mẫu: '+e.message); }
    };

    const invImport = async ()=>{
      const input = document.createElement('input'); input.type='file'; input.accept='.xlsx,.xls,.csv';
      input.onchange = async ()=>{
        const f = input.files[0]; if(!f) return;
        try{
          const buf = await f.arrayBuffer(); const wb = XLSX.read(buf,{type:'array'});
          const sheet = wb.Sheets[wb.SheetNames[0]]; const json = XLSX.utils.sheet_to_json(sheet,{defval:''});
          const rows = []; const errors=[];
          json.forEach((r,idx)=>{
            const row = {
              id: String(r.Id||r.ID||('iv-'+(Date.now()+idx))),
              exam: String(r.Exam||'').trim(),
              courseCode: String(r.CourseCode||'').trim(),
              courseName: String(r.CourseName||'').trim(),
              group: String(r.Group||'').trim(),
              date: String(r.Date||'').trim(),
              slot: String(r.Slot||'').trim(),
              room: String(r.Room||'').trim(),
              students: Number(r.Students||0)||0,
              proctor1: String(r.Proctor1||'').trim(),
              proctor2: String(r.Proctor2||'').trim(),
              status: String(r.Status||'draft').trim().toLowerCase(),
              note: String(r.Note||'').trim()
            };
            const err=[]; if(!row.exam) err.push('Thiếu Exam'); if(!row.courseCode) err.push('Thiếu CourseCode'); if(!row.courseName) err.push('Thiếu CourseName');
            if(err.length) errors.push({row:idx+2, errors:err});
            rows.push(row);
          });
          if(errors.length){ alert('Lỗi dữ liệu:\n'+errors.map(e=>`Hàng ${e.row}: ${e.errors.join(', ')}`).join('\n')); }
          await window.idb?.bulkPut?.('invigilations', rows);
          setInvigs(prev=>{
            const map={}; prev.forEach(x=>map[String(x.id)]=x); rows.forEach(x=> map[String(x.id)] = x); return Object.values(map);
          });
          alert('Đã nhập '+rows.length+' bản ghi phân công coi thi.');
        }catch(e){ alert('Nhập Excel lỗi: '+e.message); }
      };
      input.click();
    };

    const invExport = async ()=>{
      try{
        const arr = invigs; if(!arr.length){ alert('Không có dữ liệu để xuất.'); return; }
        const data = arr.map(r=>({
          Id:r.id, Exam:r.exam, CourseCode:r.courseCode, CourseName:r.courseName, Group:r.group, Date:r.date, Slot:r.slot, Room:r.room, Students:r.students,
          Proctor1:r.proctor1, Proctor2:r.proctor2, Status:r.status, Note:r.note
        }));
        const ws = XLSX.utils.json_to_sheet(data); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Invigilation');
        XLSX.writeFile(wb, 'Phan_cong_coi_thi.xlsx');
      }catch(e){ alert('Xuất Excel lỗi: '+e.message); }
    };

    const invAdd = ()=>{ setInvEditing({ id: 'iv-'+Date.now(), status:'draft', students:0 }); setInvDrawerOpen(true); };
    const invEdit = (r)=>{ setInvEditing(r); setInvDrawerOpen(true); };
    const invSave = async (rec)=>{
      try{
        await window.idb?.put?.('invigilations', rec);
        setInvigs(prev=>{
          const map={}; prev.forEach(x=>map[String(x.id)]=x); map[String(rec.id)] = rec; return Object.values(map);
        });
        setInvDrawerOpen(false);
      }catch(e){ alert('Lưu lỗi: '+e.message); }
    };

    // Grading: template, import, export, assign
    const handleTemplateMarks = ()=>{
      try{
        const ws = XLSX.utils.aoa_to_sheet([[ 'ClassId','StudentID','FullName','Score','Note' ], [ '123','SV001','Nguyễn A','', '' ]]);
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Template');
        XLSX.writeFile(wb, 'Mau_Nhap_diem.xlsx');
      }catch(e){ alert('Lỗi tạo mẫu: '+e.message); }
    };

    const handleImportMarks = async ()=>{
      const input = document.createElement('input'); input.type='file'; input.accept='.xlsx,.xls,.csv';
      input.onchange = async ()=>{
        const f = input.files[0]; if(!f) return;
        const buf = await f.arrayBuffer(); const wb = XLSX.read(buf,{type:'array'});
        const sheet = wb.Sheets[wb.SheetNames[0]]; const rows = XLSX.utils.sheet_to_json(sheet,{defval:''});
        const byClass = {}; const errs=[]; const toNum=v=>{ const n=parseFloat(String(v).replace(',', '.')); return isNaN(n)?null:n; };
        rows.forEach((r,i)=>{
          const classId = String(r.ClassId||'').trim(); const sid=String(r.StudentID||'').trim();
          const name = String(r.FullName||'').trim(); const score=toNum(r.Score);
          const note = String(r.Note||'').trim();
          if(!classId||!sid||!name){ errs.push(`Dòng ${i+2}: thiếu trường bắt buộc`); return; }
          if(score!=null && (score<0||score>10)){ errs.push(`Dòng ${i+2}: điểm ngoài khoảng 0-10`); return; }
          (byClass[classId] ||= []).push({ studentId:sid, fullName:name, score, note });
        });
        if (errs.length){ alert('Lỗi nhập:\n'+errs.join('\n')); return; }
        try{
          for (const [cid, list] of Object.entries(byClass)){
            await window.idb?.put?.('examMarks', { classId: cid, items: list, updatedAt: new Date().toISOString() });
            setGrading(prev=>prev.map(c=> c.id==cid ? { ...c, graded: list.filter(x=>x.score!=null).length, status: (list.filter(x=>x.score!=null).length>=(c.students||0)?'done':'grading') } : c));
          }
          alert('Đã nhập điểm cho '+Object.keys(byClass).length+' lớp.');
        }catch(e){ alert('Lỗi lưu điểm: '+e.message); }
      };
      input.click();
    };

    const handleExportMarks = async ()=>{
      try{
        const all = await window.idb?.getAll?.('examMarks') || [];
        if(!all.length){ alert('Chưa có điểm để xuất.'); return; }
        const rows=[]; all.forEach(m=> (m.items||[]).forEach(it=> rows.push({ ClassId:m.classId, StudentID:it.studentId, FullName:it.fullName, Score:it.score, Note:it.note })) );
        const ws = XLSX.utils.json_to_sheet(rows); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Marks'); XLSX.writeFile(wb, 'Bang_diem.xlsx');
      }catch(e){ alert('Xuất điểm lỗi: '+e.message); }
    };

    // ===== Yearly schedule derived rows (from invigs, fallback plans with dates) =====
    const plansByKey = React.useMemo(()=>{
      const map = new Map();
      (data.plans||[]).forEach(p=>{
        const k = `${p.courseCode||''}|${p.group||''}`;
        map.set(k, p);
      });
      return map;
    },[data.plans]);

    const yearRows = React.useMemo(()=>{
      const base = (invigs||[]).map(r=>({
        id: `iv|${r.id}`,
        date: r.date||'', slot: r.slot||'', room: r.room||'',
        courseCode: r.courseCode||'', courseName: r.courseName||'', group: r.group||'', students: r.students||0,
        method: (plansByKey.get(`${r.courseCode||''}|${r.group||''}`)?.method) || '',
        exam: r.exam||''
      }));
      // fallback from plans with date present
      const add = (data.plans||[]).filter(p=>p.date).map(p=>({
        id: `pl|${p.id}`,
        date: p.date||'', slot: '', room: '',
        courseCode: p.courseCode||'', courseName: p.courseName||'', group: p.group||'', students: p.students||0,
        method: p.method||'',
        exam: p.exam||''
      }));
      const merged = [...base, ...add];
      const term = (yearFilters.q||'').trim().toLowerCase();
      const yr = (yearFilters.year||'');
      const mthd = (yearFilters.method||'');
      return merged.filter(x=>{
        if (yr && !(x.exam||'').includes(yr)) return false;
        if (mthd && String(x.method||'')!==mthd) return false;
        if (term && !(`${x.courseCode} ${x.courseName} ${x.group} ${x.room}`.toLowerCase().includes(term))) return false;
        return true;
      }).sort((a,b)=> String(a.date||'').localeCompare(String(b.date||'')) || String(a.slot||'').localeCompare(String(b.slot||'')) );
    },[invigs, data.plans, yearFilters, plansByKey]);

    // examPapers helpers
    const paperKey = (row)=> `${(row.date||'').slice(0,10)}|${row.courseCode||''}|${row.group||''}`;
    const papersMap = React.useMemo(()=>{ const m={}; papers.forEach(p=> m[p.id]=p); return m; },[papers]);
    const getPaperRec = (row)=> papersMap[paperKey(row)] || { id: paperKey(row), method: row.method||'', paper:{ assignee:'', deadline:'', status:'new' }, answer:{ assignee:'', deadline:'', status:'new' }, note:'' };
    const upsertPaper = async (rec)=>{
      try{ await window.idb?.put?.('examPapers', rec); } catch{}
      try{ const next = [...papers.filter(p=>p.id!==rec.id), rec]; setPapers(next); localStorage.setItem('ex.papers', JSON.stringify(next)); }catch{}
    };

    // Final grading helpers
    const ensureSteps = (cls)=> ({ ...cls, steps: cls.steps || { round1:{done:false}, check:{done:false}, importFile:{done:false}, inputSystem:{done:false}, deliveredDate:'' } });
    const updateSteps = async (id, steps)=>{
      try{
        const old = (await window.idb?.getAll?.('gradingClasses'))?.find(x=>String(x.id)===String(id));
        const rec = { ...(old||{}), steps };
        await window.idb?.put?.('gradingClasses', rec);
      }catch{}
      setGrading(prev=> prev.map(c=> String(c.id)===String(id) ? { ...c, steps } : c));
    };

    const finalRows = React.useMemo(()=>{
      const term=(finalFilters.q||'').trim().toLowerCase(); const step=finalFilters.step||''; const od=finalFilters.overdue||''; const now=new Date();
      return grading.map(ensureSteps).filter(c=>{
        if (term && !(`${c.group||''} ${c.courseCode||''} ${c.courseName||''}`.toLowerCase().includes(term))) return false;
        if (step==='pending1' && c.steps?.round1?.done) return false;
        if (step==='pendingCheck' && c.steps?.check?.done) return false;
        if (od==='over' && c.deadline && new Date(c.deadline)>=now) return false;
        return true;
      }).sort((a,b)=> String(a.deadline||'').localeCompare(String(b.deadline||'')));
    },[grading, finalFilters]);

    const handleAssign = ()=> setAssignOpen(true);

    const handleConfirmAssign = async ({ ids, assignee, deadline })=>{
      try{
        const exists = await window.idb?.getAll?.('gradingClasses') || [];
        const exMap = {}; exists.forEach(e=> exMap[String(e.id)] = e);
        const plans = data.plans || [];
        const now = new Date();
        const dl = new Date(deadline);
        const upserts = ids.map(id=>{
          const p = plans.find(x=> String(x.id)===String(id));
          const base = {
            id: String(id),
            group: p?.group||'', courseCode: p?.courseCode||'', courseName: p?.courseName||'', students: p?.students||0
          };
          const old = exMap[String(id)]||{};
          return { ...base, ...old, received: now.toISOString(), deadline: dl.toISOString(), status: 'grading', assignedTo: assignee||old.assignedTo||'', graded: old.graded||0 };
        });
        await window.idb?.bulkPut?.('gradingClasses', upserts);
        setGrading(prev=>{
          const map={}; prev.forEach(c=>map[String(c.id)]=c);
          upserts.forEach(u=>{ map[String(u.id)]=u; });
          return Object.values(map);
        });
        setAssignOpen(false);
        alert('Đã giao nhiệm vụ cho '+ids.length+' lớp.');
      }catch(e){ alert('Lỗi giao nhiệm vụ: '+e.message); }
    };

    const handleInitFromPlans = async ()=>{
      try{
        const plans = data.plans || [];
        let source = plans.filter(p=> ['tested','assigned','graded'].includes(p.status));
        if(!source.length) source = plans; // fallback
        if(!source.length){ alert('Chưa có Kế hoạch kỳ thi để khởi tạo.'); return; }
        const now = new Date(); const deadline = new Date(now.getTime()+7*24*60*60*1000);
        const records = source.map(p=>({
          id: String(p.id),
          group: p.group,
          courseCode: p.courseCode,
          courseName: p.courseName,
          students: p.students||0,
          received: now.toISOString(),
          deadline: deadline.toISOString(),
          status: 'new',
          graded: 0
        }));
        await window.idb?.bulkPut?.('gradingClasses', records);
        setGrading(records);
        alert('Đã khởi tạo '+records.length+' lớp cần chấm.');
      }catch(e){ alert('Lỗi khởi tạo: '+e.message); }
    };

    // Grading filters & sorting
    const filteredGrading = React.useMemo(()=>{
      const term = gSearchDeb.trim().toLowerCase();
      const now = new Date();
      return grading.filter(g=>{
        if (term && !(`${g.group||''}`.toLowerCase().includes(term) || `${g.courseCode||''}`.toLowerCase().includes(term) || `${g.courseName||''}`.toLowerCase().includes(term))) return false;
        if (filters.status && g.status!==filters.status) return false;
        if (filters.deadline==='3d'){
          const d = g.deadline? new Date(g.deadline) : null; if(!d) return false;
          const in3 = new Date(); in3.setDate(in3.getDate()+3);
          if (d>in3) return false;
        }
        if (filters.deadline==='over'){
          const d = g.deadline? new Date(g.deadline) : null; if(!d) return false;
          if (d>=now) return false;
        }
        return true;
      });
  },[grading,gSearchDeb,filters]);

    const sortedGrading = React.useMemo(()=>{
      const arr = filteredGrading.slice();
      const dir = gSort.dir==='asc'?1:-1;
      if (gSort.key==='deadline'){
        arr.sort((a,b)=>{
          const da=a.deadline?new Date(a.deadline).getTime():Infinity;
          const db=b.deadline?new Date(b.deadline).getTime():Infinity;
          return (da-db)*dir;
        });
      } else if (gSort.key==='progress'){
        arr.sort((a,b)=>{
          const pa=(a.students? (a.graded||0)/a.students : 0);
          const pb=(b.students? (b.graded||0)/b.students : 0);
          return (pa-pb)*dir;
        });
      } else if (gSort.key==='status'){
        arr.sort((a,b)=> String(a.status||'').localeCompare(String(b.status||''))*dir);
      }
      return arr;
    },[filteredGrading,gSort]);

    const openRowMenu = (row, btn)=>{
      const rect = btn.getBoundingClientRect();
      const x = rect.left; const y = rect.bottom + 6;
      setMenuState({ open:true, x, y, row });
      // close on outside click
      const onDoc = (ev)=>{
        if(!(ev.target.closest && ev.target.closest('#grading-row-menu'))){ setMenuState(s=>({...s, open:false})); document.removeEventListener('click', onDoc); }
      };
      setTimeout(()=> document.addEventListener('click', onDoc), 0);
    };

    const RowMenu = ()=> !menuState.open? null : (
      React.createElement('div',{id:'grading-row-menu', style:{position:'fixed', left:menuState.x, top:menuState.y, zIndex: 2000}, className:'tw-w-48 tw-bg-white tw-rounded-md tw-shadow-sm tw-border tw-border-slate-200'},
        React.createElement('button',{className:'tw-w-full tw-text-left tw-px-3 tw-py-2 hover:tw-bg-slate-50', onClick:()=>{ setMenuState(s=>({...s, open:false})); menuState.row && handleImportOne(menuState.row); }}, React.createElement('i',{className:'fas fa-file-import tw-mr-2'}),'Nhập điểm'),
        React.createElement('button',{className:'tw-w-full tw-text-left tw-px-3 tw-py-2 hover:tw-bg-slate-50', onClick:()=>{ setMenuState(s=>({...s, open:false})); if(menuState.row){ setDrawerClass(menuState.row); setDrawerOpen(true); } }}, React.createElement('i',{className:'fas fa-eye tw-mr-2'}),'Xem bảng điểm'),
        React.createElement('button',{className:'tw-w-full tw-text-left tw-px-3 tw-py-2 hover:tw-bg-slate-50', onClick:()=>{ setMenuState(s=>({...s, open:false})); menuState.row && window.print(); }}, React.createElement('i',{className:'fas fa-print tw-mr-2'}),'In biên bản'),
        React.createElement('button',{disabled:menuState.row?.status==='locked', className:'tw-w-full tw-text-left tw-px-3 tw-py-2 hover:tw-bg-slate-50'+(menuState.row?.status==='locked'?' tw-opacity-50 tw-cursor-not-allowed':''), onClick:()=>{ setMenuState(s=>({...s, open:false})); if(menuState.row && menuState.row.status!=='locked') window.__lockClass && window.__lockClass(menuState.row); }}, React.createElement('i',{className:'fas fa-lock tw-mr-2'}),'Chốt điểm')
      )
    );

    const handleImportOne = async (cls)=>{
      const ws = XLSX.utils.aoa_to_sheet([[ 'ClassId','StudentID','FullName','Score','Note' ]]);
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Template');
      alert('Hãy dùng Nhập điểm và chọn file cho lớp '+(cls.id||''));
    };

    const onBackup = async ()=>{
      try{
        const classes = await window.idb?.getAll?.('gradingClasses')||[];
        const marks = await window.idb?.getAll?.('examMarks')||[];
        const blob = new Blob([JSON.stringify({ classes, marks }, null, 2)], { type:'application/json' });
        const a = document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='khao-thi-backup.json'; a.click(); URL.revokeObjectURL(a.href);
      }catch(e){ alert('Sao lưu lỗi: '+e.message); }
    };
    const onRestore = async ()=>{
      const input = document.createElement('input'); input.type='file'; input.accept='.json';
      input.onchange = async ()=>{
        const f = input.files[0]; if(!f) return; try{
          const text = await f.text(); const obj = JSON.parse(text||'{}');
          if(Array.isArray(obj.classes)) await window.idb?.bulkPut?.('gradingClasses', obj.classes);
          if(Array.isArray(obj.marks)) await window.idb?.bulkPut?.('examMarks', obj.marks);
          setGrading(await window.idb?.getAll?.('gradingClasses')||[]);
          alert('Đã phục hồi dữ liệu.');
        }catch(e){ alert('Phục hồi lỗi: '+e.message); }
      };
      input.click();
    };

    // expose a simple locker for row menu
    window.__lockClass = async (r)=>{
      if(!confirm('Chốt điểm lớp này? Sau khi chốt sẽ không chỉnh sửa.')) return;
      try{
        const old = (await window.idb?.getAll?.('gradingClasses'))?.find(x=>String(x.id)===String(r.id));
        const rec = { ...(old||r), status:'locked' };
        await window.idb?.put?.('gradingClasses', rec);
        setGrading(prev=> prev.map(x=> String(x.id)===String(r.id)? {...x, status:'locked'} : x));
        alert('Đã chốt điểm.');
      }catch(e){ alert('Lỗi chốt điểm: '+e.message); }
    };

    // Calendar renderer for Schedule tab (simple month view of current month)
    const renderScheduleCalendar = ()=>{
      const today = new Date();
      const year = today.getFullYear();
      const month = today.getMonth();
      const first = new Date(year, month, 1);
      const startDay = first.getDay();
      const days = new Date(year, month+1, 0).getDate();
      const eventsByDate = {};
      invigs.forEach(function(ev){
        if(!ev.date) return;
        const d = new Date(ev.date);
        if(d.getMonth()!==month || d.getFullYear()!==year) return;
        const day = d.getDate();
        if(!eventsByDate[day]) eventsByDate[day] = [];
        eventsByDate[day].push(ev);
      });
      const cells = [];
      for(var i=0;i<startDay;i++){ cells.push(null); }
      for(var dd=1; dd<=days; dd++){ cells.push(dd); }
      return React.createElement('div',null,
        React.createElement('div',{className:'tw-grid tw-grid-cols-7 tw-gap-2 tw-mb-3'}, ['CN','T2','T3','T4','T5','T6','T7'].map(function(h){ return React.createElement('div',{key:h,className:'tw-text-center tw-text-xs tw-font-medium tw-text-slate-500'},h); })),
        React.createElement('div',{className:'tw-grid tw-grid-cols-7 tw-gap-2'},
          cells.map(function(dayVal,idx){
            return React.createElement('div',{key:idx,className:'tw-min-h-[90px] tw-bg-white tw-border tw-border-slate-200 tw-rounded-md tw-p-1 tw-flex tw-flex-col'},
              dayVal? React.createElement('div',{className:'tw-text-xs tw-font-semibold tw-text-slate-600'}, dayVal):null,
              dayVal && (eventsByDate[dayVal]||[]).map(function(ev){
                return React.createElement('button',{
                  key:ev.id,
                  className:'tw-w-full tw-text-left tw-text-[10px] tw-mt-1 tw-rounded-sm tw-px-1 tw-py-0.5 tw-bg-blue-100 tw-text-blue-700 hover:tw-bg-blue-200',
                  onClick:function(){ alert((ev.exam||'')+'\n'+(ev.courseCode||'')+' '+(ev.group||'')+'\nPhòng: '+(ev.room||'')); }
                }, (ev.courseCode||'')+'-'+(ev.group||''));
              })
            );
          })
        )
      );
    };

  return React.createElement('div',{className:'tw-font-sans'},
      React.createElement('div',{className:'tw-bg-white tw-text-slate-800 tw-rounded-xl tw-border tw-border-slate-200 tw-shadow-sm'},
        React.createElement(Tabs,{active:tab,onChange:setTab}),
  (tab==='plans') && React.createElement(Toolbar,{onAdd:onAdd,onExcel:onExcel,onTemplate:onTemplate,onImport:onImport,onPrint:onPrint,search,setSearch,filters,setFilters}),
        (tab==='schedule') && React.createElement('div',{className:'tw-px-5 tw-pt-3 tw-pb-3 tw-space-y-3'},
          React.createElement('div',{className:'tw-flex tw-items-center tw-justify-between tw-flex-wrap tw-gap-3'},
            React.createElement('div',{className:'tw-inline-flex tw-bg-slate-100 tw-rounded-full tw-p-1'},
              React.createElement('button',{className:'tw-text-sm tw-px-4 tw-py-1.5 tw-rounded-full '+(scheduleMode==='list'?'tw-bg-white tw-shadow-sm tw-border tw-border-slate-200':'tw-text-slate-700'), onClick:()=>setScheduleMode('list')},'Dạng bảng'),
              React.createElement('button',{className:'tw-text-sm tw-px-4 tw-py-1.5 tw-rounded-full '+(scheduleMode==='calendar'?'tw-bg-white tw-shadow-sm tw-border tw-border-slate-200':'tw-text-slate-700'), onClick:()=>setScheduleMode('calendar')},'Dạng lịch')
            ),
            React.createElement('div',{className:'tw-flex tw-gap-2'},
              React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:invTemplate}, React.createElement('i',{className:'fas fa-file-arrow-down tw-mr-1'}),'Mẫu Excel'),
              React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:invImport}, React.createElement('i',{className:'fas fa-file-import tw-mr-1'}),'Nhập Excel'),
              React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:invExport}, React.createElement('i',{className:'fas fa-file-excel tw-mr-1'}),'Xuất Excel'),
              React.createElement('button',{className:'tw-inline-flex tw-items-center tw-gap-2 tw-bg-blue-600 tw-text-white tw-text-sm tw-font-medium tw-px-4 tw-py-2 tw-rounded-full', onClick:invAdd}, React.createElement('i',{className:'fas fa-plus'}),'Thêm lịch thi')
            )
          ),
          React.createElement('div',{className:'tw-flex tw-flex-wrap tw-items-center tw-gap-2'},
            React.createElement('input',{type:'date',className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:schFilters.date||'', onChange:e=>setSchFilters(f=>({...f,date:e.target.value}))}),
            React.createElement('input',{placeholder:'Phòng',className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:schFilters.room||'', onChange:e=>setSchFilters(f=>({...f,room:e.target.value}))}),
            React.createElement('select',{className:'tw-px-3 tw-py-2 tw-border tw-border-gray-200 tw-rounded-md tw-text-sm', value:schFilters.status||'', onChange:e=>setSchFilters(f=>({...f,status:e.target.value}))},
              React.createElement('option',{value:''},'Trạng thái'),
              React.createElement('option',{value:'draft'},'Nháp'),
              React.createElement('option',{value:'assigned'},'Đã phân công'),
              React.createElement('option',{value:'done'},'Đã coi')
            ),
            React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-md tw-border tw-border-slate-300', onClick:()=>setSchFilters({date:'',room:'',status:''})},'Xóa lọc')
          )
        ),
        (tab==='grading') && React.createElement(GradingToolbar,{
          onTemplate:handleTemplateMarks,
          onImport:handleImportMarks,
          onExport:handleExportMarks,
          onAssign:handleAssign,
          onBackup,
          onRestore,
          search,setSearch,filters,setFilters,
          mode: gradingMode, setMode: setGradingMode,
          finalFilters, setFinalFilters
        })
      ),
      // Grading steps mode table
  (tab==='plans') && React.createElement(PlansTable,{ rows: filtered, onView:()=>{}, onAssign:()=>{}, onPrint:()=>{}, onEditDate: onEditPlanDate }),
  (tab==='grading' && gradingMode==='steps') && React.createElement('div',null,
        React.createElement('div',{className:'tw-px-5 tw-py-3 tw-space-y-3'},
          React.createElement('div',{className:'tw-relative'},
            React.createElement('input',{className:'tw-w-full tw-pl-10 tw-pr-4 tw-py-2.5 tw-border tw-border-gray-200 tw-rounded-full', placeholder:'Tìm lớp/học phần ...', value:finalFilters.q, onChange:e=>setFinalFilters(f=>({...f,q:e.target.value}))}),
            React.createElement('i',{className:'fas fa-search tw-absolute tw-left-3.5 tw-top-1/2 -tw-translate-y-1/2 tw-text-slate-400'})
          )
        ),
        React.createElement('div',{className:'tw-px-5 tw-pb-5'},
          React.createElement('div',{className:'tw-overflow-x-auto tw-rounded-lg tw-shadow-sm tw-border tw-border-gray-200'},
            React.createElement('table',{className:'tw-min-w-full tw-text-sm tw-font-sans tw-bg-white tw-text-slate-800'},
              React.createElement('thead',{className:'tw-bg-slate-50'},
                React.createElement('tr',{className:'tw-text-left'},
                  React.createElement('th',{className:'tw-px-6 tw-py-3'},'Lớp'),
                  React.createElement('th',{className:'tw-px-6 tw-py-3'},'Học phần'),
                  React.createElement('th',{className:'tw-px-6 tw-py-3'},'Người chấm'),
                  React.createElement('th',{className:'tw-px-6 tw-py-3'},'SV'),
                  React.createElement('th',{className:'tw-px-6 tw-py-3'},'Hạn nộp'),
                  React.createElement('th',{className:'tw-px-6 tw-py-3'},'Bước'),
                  React.createElement('th',{className:'tw-px-6 tw-py-3'},'Ngày chuyển')
                )
              ),
              React.createElement('tbody',null,
                finalRows.map(c=> React.createElement('tr',{key:c.id,className:'tw-border-b tw-border-gray-200 hover:tw-bg-slate-50'},
                  React.createElement('td',{className:'tw-px-6 tw-py-3'}, c.group||''),
                  React.createElement('td',{className:'tw-px-6 tw-py-3'}, `${c.courseCode||''} - ${c.courseName||''}`),
                  React.createElement('td',{className:'tw-px-6 tw-py-3'}, c.assignedTo||''),
                  React.createElement('td',{className:'tw-px-6 tw-py-3'}, c.students||0),
                  React.createElement('td',{className:'tw-px-6 tw-py-3', style:{color:(c.deadline && new Date(c.deadline)<new Date())?'#b91c1c':undefined}}, c.deadline?formatVN(c.deadline):''),
                  React.createElement('td',{className:'tw-px-6 tw-py-3'},
                    React.createElement('div',{className:'tw-flex tw-items-center tw-gap-3 tw-flex-wrap'},
                      React.createElement('label',{className:'tw-flex tw-items-center tw-gap-1'}, React.createElement('input',{type:'checkbox', checked:!!c.steps?.round1?.done, onChange:e=> updateSteps(c.id, { ...c.steps, round1:{ ...(c.steps?.round1||{}), done:e.target.checked, date: e.target.checked? new Date().toISOString() : (c.steps?.round1?.date||'') } }) }), 'Chấm lần 1'),
                      React.createElement('label',{className:'tw-flex tw-items-center tw-gap-1'}, React.createElement('input',{type:'checkbox', checked:!!c.steps?.check?.done, onChange:e=> updateSteps(c.id, { ...c.steps, check:{ ...(c.steps?.check||{}), done:e.target.checked, date: e.target.checked? new Date().toISOString() : (c.steps?.check?.date||'') } }) }), 'Chấm kiểm tra'),
                      React.createElement('label',{className:'tw-flex tw-items-center tw-gap-1'}, React.createElement('input',{type:'checkbox', checked:!!c.steps?.importFile?.done, onChange:e=> updateSteps(c.id, { ...c.steps, importFile:{ ...(c.steps?.importFile||{}), done:e.target.checked, date: e.target.checked? new Date().toISOString() : (c.steps?.importFile?.date||'') } }) }), 'Nhập điểm file'),
                      React.createElement('label',{className:'tw-flex tw-items-center tw-gap-1'}, React.createElement('input',{type:'checkbox', checked:!!c.steps?.inputSystem?.done, onChange:e=> updateSteps(c.id, { ...c.steps, inputSystem:{ ...(c.steps?.inputSystem||{}), done:e.target.checked, date: e.target.checked? new Date().toISOString() : (c.steps?.inputSystem?.date||'') } }) }), 'Vào điểm hệ thống')
                    )
                  ),
                  React.createElement('td',{className:'tw-px-6 tw-py-3'},
                    React.createElement('input',{type:'date', className:'tw-px-3 tw-py-2 tw-border tw-border-slate-300 tw-rounded-md', value:(c.steps?.deliveredDate||'').slice(0,10), onChange:e=> updateSteps(c.id, { ...c.steps, deliveredDate:e.target.value }) })
                  )
                ))
              )
            )
          )
    )
  ),
  // Grading overview mode
    (tab==='grading' && gradingMode!=='steps') && React.createElement(React.Fragment,null,
        React.createElement(GradingStats,{grading}),
        grading.length
          ? React.createElement(GradingTable,{
              rows: sortedGrading.map(c=>({ ...c, graded: c.graded||0 })),
              onImportOne: handleImportOne,
              onView:(cls)=>{ setDrawerClass(cls); setDrawerOpen(true); },
              onPrint: ()=> window.print(),
              onSort: (key)=> setGSort(s=> ({ key, dir: (s.key===key && s.dir==='asc')?'desc':'asc' })),
              sortKey: gSort.key,
              sortDir: gSort.dir,
              onOpenMenu: openRowMenu
            })
          : React.createElement('div',{className:'tw-px-5 tw-py-8 tw-text-sm tw-text-slate-600'},
              React.createElement('div',{className:'tw-flex tw-items-center tw-justify-between tw-flex-wrap tw-gap-3'},
                React.createElement('div',null,
                  React.createElement('div',{className:'tw-text-slate-700 tw-font-medium tw-mb-1'},'Chưa có lớp cần chấm.'),
                  React.createElement('div',{className:'tw-text-slate-500'},'Bạn có thể khởi tạo từ Kế hoạch kỳ thi hoặc nhập trực tiếp từ Excel. Mẫu gồm: ClassId, StudentID, FullName, Score, Note (Score 0–10).')
                ),
                React.createElement('div',{className:'tw-flex tw-gap-2'},
                  React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:handleTemplateMarks}, React.createElement('i',{className:'fas fa-file-arrow-down tw-mr-1'}),'Tải mẫu Excel'),
                  React.createElement('button',{className:'tw-text-sm tw-px-3 tw-py-2 tw-rounded-full tw-bg-slate-100 tw-border tw-border-slate-200', onClick:handleImportMarks}, React.createElement('i',{className:'fas fa-file-import tw-mr-1'}),'Nhập điểm'),
                  React.createElement('button',{className:'tw-inline-flex tw-items-center tw-gap-2 tw-bg-blue-600 tw-text-white tw-text-sm tw-font-medium tw-px-4 tw-py-2 tw-rounded-full', onClick:handleInitFromPlans}, React.createElement('i',{className:'fas fa-rocket'}),'Khởi tạo từ Kế hoạch')
                )
              )
            )
  ),
  // Schedule tab content (list or calendar)
      (tab==='schedule') && (scheduleMode==='list'
        ? (invigs.length
            ? React.createElement('div',{className:'tw-px-5 tw-pb-5'},
                React.createElement('div',{className:'tw-overflow-x-auto tw-rounded-lg tw-shadow-sm tw-border tw-border-gray-200'},
                  React.createElement('table',{className:'tw-min-w-full tw-text-sm tw-font-sans tw-bg-white tw-text-slate-800'},
                    React.createElement('thead',{className:'tw-bg-slate-50'},
                      React.createElement('tr',{className:'tw-text-left'},
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'Kỳ thi'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'Mã HP'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'Ngày thi'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'Giờ thi'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'Phòng'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'Hình thức'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'CB Ra đề'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'Hạn nộp đề'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'Trạng thái đề'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'CB Coi thi'),
                        React.createElement('th',{className:'tw-px-6 tw-py-3'},'Trạng thái')
                      )
                    ),
                    React.createElement('tbody',null,
                      invigs.filter(r=>{ if (schFilters.date && (r.date||'').slice(0,10)!==schFilters.date) return false; if (schFilters.room && !String(r.room||'').toLowerCase().includes(schFilters.room.toLowerCase())) return false; if (schFilters.status && (r.status||'')!==schFilters.status) return false; return true; }).map(r=>{
                        const plan = (data.plans||[]).find(p=> p.courseCode===r.courseCode && p.group===r.group) || {};
                        return React.createElement('tr',{key:r.id,className:'tw-border-b tw-border-gray-200 hover:tw-bg-slate-50'},
                          React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.exam||''),
                          React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.courseCode||''),
                          React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.date?formatVN(r.date):''),
                          React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.slot||''),
                          React.createElement('td',{className:'tw-px-6 tw-py-3'}, r.room||''),
                          React.createElement('td',{className:'tw-px-6 tw-py-3'}, plan.method||''),
                          React.createElement('td',{className:'tw-px-6 tw-py-3 tw-cursor-pointer', onClick:async()=>{ const val=prompt('CB Ra đề', r.paperAuthor||''); if(val!=null){ const rec={...r,paperAuthor:val}; await window.idb?.put?.('invigilations', rec); setInvigs(list=> list.map(x=> x.id===r.id? rec : x)); }}}, r.paperAuthor||''),
                          React.createElement('td',{className:'tw-px-6 tw-py-3 tw-cursor-pointer', onClick:async()=>{ const val=prompt('Hạn nộp đề (YYYY-MM-DD)', (r.paperDeadline||'').slice(0,10)); if(val!=null){ const rec={...r,paperDeadline:val}; await window.idb?.put?.('invigilations', rec); setInvigs(list=> list.map(x=> x.id===r.id? rec : x)); }}}, r.paperDeadline?formatVN(r.paperDeadline):''),
                          React.createElement('td',{className:'tw-px-6 tw-py-3 tw-cursor-pointer', onClick:async()=>{ const val=prompt('Trạng thái đề: pending/submitted', r.paperStatus||'pending'); if(val){ const rec={...r,paperStatus: val==='submitted'?'submitted':'pending'}; await window.idb?.put?.('invigilations', rec); setInvigs(list=> list.map(x=> x.id===r.id? rec : x)); }}}, React.createElement(PaperStatusTag,{status:r.paperStatus||'pending'})),
                          React.createElement('td',{className:'tw-px-6 tw-py-3 tw-cursor-pointer', onClick:async()=>{ const val=prompt('Giám thị (cách nhau dấu ,)', [r.proctor1,r.proctor2].filter(Boolean).join(', ')); if(val!=null){ const parts = val.split(',').map(s=>s.trim()).filter(Boolean); const rec={...r, proctor1:parts[0]||'', proctor2:parts[1]||''}; await window.idb?.put?.('invigilations', rec); setInvigs(list=> list.map(x=> x.id===r.id? rec : x)); }}}, [r.proctor1,r.proctor2].filter(Boolean).join(' / ')),
                          React.createElement('td',{className:'tw-px-6 tw-py-3'}, React.createElement(InvStatusBadge,{status:r.status||'draft'}))
                        );
                      })
                    )
                  )
                )
              )
            : React.createElement('div',{className:'tw-px-5 tw-py-6 tw-text-sm tw-text-slate-600'},'Chưa có lịch thi. Hãy Nhập Excel hoặc Thêm lịch thi.') )
        : React.createElement('div',{className:'tw-px-5 tw-pb-5'}, renderScheduleCalendar())
      ),
      // Shared modals/drawers
      (tab==='grading' && assignOpen) && React.createElement(AssignModal,{ open: assignOpen, onClose: ()=> setAssignOpen(false), plans: data.plans, onConfirm: handleConfirmAssign }),
      (tab==='grading' && drawerOpen) && React.createElement(MarksDrawer,{ open: drawerOpen, onClose: ()=> setDrawerOpen(false), cls: drawerClass }),
      (tab==='grading') && React.createElement(RowMenu,null),
      (tab==='schedule' && invDrawerOpen) && React.createElement(InvDrawer,{ open: invDrawerOpen, onClose: ()=>setInvDrawerOpen(false), item: invEditing, onSave: invSave })
    );
  }

  // Mount AssignModal so it overlays when open (only in grading tab)
  // We append it inside the ExamsView render: create a portal-like simple render at end

  function mount(target){
    const host = typeof target==='string'? document.querySelector(target) : target;
    if(!host) return null;
    try{
      if (ReactDOM.createRoot) {
        const root = ReactDOM.createRoot(host);
        root.render(React.createElement(ErrorBoundary,null, React.createElement(ExamsView)));
  setTimeout(()=>{ try{ if(!host.innerHTML.trim()){ console.warn('[ExamsModule] Empty HTML after render (createRoot). Injecting diagnostic box.'); host.innerHTML='<div style="background:#fff;border:1px solid #e2e8f0;padding:16px;border-radius:12px;color:#0f172a">Không thể hiển thị Khảo thí (empty tree). Có thể shim React thiếu hook hoặc lỗi runtime sớm.</div>'; } else { console.log('[ExamsModule] Render HTML length (createRoot):', host.innerHTML.length); } }catch{} },50);
        return { root };
      } else if (ReactDOM.render) {
        ReactDOM.render(React.createElement(ErrorBoundary,null, React.createElement(ExamsView)), host);
  setTimeout(()=>{ try{ if(!host.innerHTML.trim()){ console.warn('[ExamsModule] Empty HTML sau render (legacy). Chèn chẩn đoán.'); host.innerHTML='<div style="background:#fff;border:1px solid #e2e8f0;padding:16px;border-radius:12px;color:#0f172a">Không thể hiển thị Khảo thí (empty legacy). Kiểm tra ExamsView return.</div>'; } else { console.log('[ExamsModule] Render HTML length (legacy):', host.innerHTML.length); } }catch{} },50);
        return { legacy: true };
      } else {
        throw new Error('ReactDOM không khả dụng');
      }
    }catch(err){
      console.error('ExamsModule mount error:', err);
      host.innerHTML = '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;color:#0f172a">'+
        '<div style="font-weight:700;margin-bottom:6px">Không thể tải module Khảo thí</div>'+
        '<div style="color:#64748b;font-size:14px">'+ (err&&err.message? err.message : 'Lỗi không xác định') +'</div>'+
      '</div>';
      return null;
    }
  }

  window.ExamsModule = { renderInto: mount };
})();
