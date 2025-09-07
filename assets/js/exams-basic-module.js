/* Vanilla Exams Module (multi-tab) - Offline Only
   Tabs:
   1. Công tác khảo thí (plans)
   2. Lịch thi cả năm học (annual schedule)
   3. Chấm thi kết thúc HP (grading)
   Features: localStorage persistence, filters, export Excel/PDF, print.
*/
(function(){
  if (window.ExamsModule && window.ExamsModule.__VANILLA__) return;
  const VERSION = '2025-08-23-vanilla-2';
  try { console.log('%c[ExamsVanilla] Multi-tab Version '+VERSION,'color:#2563eb;font-weight:600'); }catch{}

  const KEYS = {
    plans: 'exams.plans.v2',
    schedule: 'exams.schedule.v1',
    grading: 'exams.grading.v1'
  };
  // Unified color system for all tabs - accessible and print-friendly
  const COLOR_SYSTEM = {
    success: { bg: '#10b981', color: '#ffffff', bgLight: '#d1fae5', colorDark: '#065f46', label: 'Đã hoàn thành' },
    primary: { bg: '#3b82f6', color: '#ffffff', bgLight: '#dbeafe', colorDark: '#1e40af', label: 'Đang xử lý' },
    warning: { bg: '#f59e0b', color: '#ffffff', bgLight: '#fef3c7', colorDark: '#92400e', label: 'Đang chuẩn bị' },
    info: { bg: '#f97316', color: '#ffffff', bgLight: '#fed7aa', colorDark: '#c2410c', label: 'Đã xếp phòng' },
    danger: { bg: '#ef4444', color: '#ffffff', bgLight: '#fee2e2', colorDark: '#dc2626', label: 'Lỗi/Chưa hoàn thành' }
  };

  const STATUS_FLOW = ['prepare','roomed','assigned','tested','graded'];
  const STATUS_META = {
    prepare: { ...COLOR_SYSTEM.warning, label: 'Chuẩn bị', type: 'warning' },
    roomed: { ...COLOR_SYSTEM.info, label: 'Đã xếp phòng', type: 'info' },
    assigned: { ...COLOR_SYSTEM.primary, label: 'Đã phân công', type: 'primary' },
    tested: { ...COLOR_SYSTEM.primary, label: 'Đã thi', type: 'primary' },
    graded: { ...COLOR_SYSTEM.success, label: 'Đã chấm', type: 'success' }
  };

  // Grading status flow and metadata with unified colors
  const GRADING_FLOW = ['preparing','graded-first','checking','entering-scores','uploading-scores','returned'];
  const GRADING_META = {
    preparing: { ...COLOR_SYSTEM.warning, label: 'Chuẩn bị chấm', type: 'warning' },
    'graded-first': { ...COLOR_SYSTEM.primary, label: 'Đã chấm lần 1', type: 'primary' },
    checking: { ...COLOR_SYSTEM.primary, label: 'Chấm kiểm tra', type: 'primary' },
    'entering-scores': { ...COLOR_SYSTEM.primary, label: 'Nhập điểm', type: 'primary' },
    'uploading-scores': { ...COLOR_SYSTEM.primary, label: 'Vào điểm bài thi', type: 'primary' },
    returned: { ...COLOR_SYSTEM.success, label: 'Đã trả bài', type: 'success' },
    error: { ...COLOR_SYSTEM.danger, label: 'Lỗi/Chưa hoàn thành', type: 'danger' }
  };

  function lsLoad(key, fallback){ try{ const r=localStorage.getItem(key); if(r) return JSON.parse(r); }catch{} return fallback.slice(); }
  function lsSave(key,val){ try{ localStorage.setItem(key, JSON.stringify(val)); }catch{} }

  // Data sets
  let data = {
    plans: lsLoad(KEYS.plans,[
      { id:1, exam:'Thi cuối kỳ HK1 2025-2026', courseCode:'LAW101', courseName:'Pháp luật đại cương', group:'01', students:120, method:'Trắc nghiệm', status:'prepare', date:'2025-12-20', instructor:'GS. Nguyễn Văn A' },
      { id:2, exam:'Thi giữa kỳ HK1 2025-2026', courseCode:'CRIM201', courseName:'Tội phạm học', group:'02', students:75, method:'Tự luận', status:'roomed', date:'2025-11-15', instructor:'PGS. Lê Văn C' },
      { id:3, exam:'Thi cuối kỳ HK1 2025-2026', courseCode:'PROC310', courseName:'Tố tụng hình sự', group:'01', students:95, method:'Vấn đáp', status:'assigned', date:'2026-01-08', instructor:'TS. Hoàng Văn E' },
      { id:4, exam:'Thi giữa kỳ HK1 2025-2026', courseCode:'ADM301', courseName:'Luật hành chính', group:'01', students:85, method:'Tự luận', status:'tested', date:'2025-12-10', instructor:'PGS. Mai Văn G' },
      { id:5, exam:'Thi cuối kỳ HK1 2025-2026', courseCode:'ECON201', courseName:'Kinh tế chính trị', group:'02', students:90, method:'Trắc nghiệm', status:'graded', date:'2025-11-25', instructor:'TS. Đỗ Thị H' }
    ]),
    schedule: lsLoad(KEYS.schedule,[
      { id:1, date:'2025-10-12', slot:'Sáng', courseCode:'LAW101', courseName:'Pháp luật đại cương', group:'01', room:'A101', method:'Trắc nghiệm', students:120, examMaker:'GS. Nguyễn Văn A', answerMaker:'TS. Trần Thị B', note:'', examType:'Giữa kỳ' },
      { id:2, date:'2025-10-12', slot:'Chiều', courseCode:'CRIM201', courseName:'Tội phạm học', group:'02', room:'B202', method:'Tự luận', students:75, examMaker:'PGS. Lê Văn C', answerMaker:'ThS. Phạm Thị D', note:'Chuẩn bị đề dự phòng', examType:'Cuối kỳ' },
      { id:3, date:'2026-01-05', slot:'Sáng', courseCode:'PROC310', courseName:'Tố tụng hình sự', group:'01', room:'C303', method:'Vấn đáp', students:95, examMaker:'TS. Hoàng Văn E', answerMaker:'ThS. Vũ Thị F', note:'', examType:'Cuối kỳ' },
      { id:4, date:'2025-11-20', slot:'Chiều', courseCode:'LAW101', courseName:'Pháp luật đại cương', group:'02', room:'A102', method:'Trắc nghiệm', students:110, examMaker:'GS. Nguyễn Văn A', answerMaker:'TS. Trần Thị B', note:'', examType:'Giữa kỳ' },
      { id:5, date:'2025-12-15', slot:'Sáng', courseCode:'ADM301', courseName:'Luật hành chính', group:'01', room:'B301', method:'Tự luận', students:85, examMaker:'PGS. Mai Văn G', answerMaker:'ThS. Đỗ Thị H', note:'', examType:'Cuối kỳ' }
    ]),
    grading: lsLoad(KEYS.grading,[
      { id:1, courseCode:'LAW101', courseName:'Pháp luật đại cương', group:'01', grader:'TS. Trần Thị B', status:'graded-first', returnDate:'2026-01-10', students:120, note:'Chấm lần 1 hoàn tất' },
      { id:2, courseCode:'CRIM201', courseName:'Tội phạm học', group:'02', grader:'ThS. Phạm Thị D', status:'checking', returnDate:'2025-12-05', students:75, note:'Đang kiểm tra chấm' },
      { id:3, courseCode:'PROC310', courseName:'Tố tụng hình sự', group:'01', grader:'ThS. Vũ Thị F', status:'entering-scores', returnDate:'2026-01-08', students:95, note:'Đang nhập điểm' },
      { id:4, courseCode:'ADM301', courseName:'Luật hành chính', group:'01', grader:'ThS. Đỗ Thị H', status:'uploading-scores', returnDate:'2025-12-20', students:85, note:'Đang vào điểm bài thi' },
      { id:5, courseCode:'LAW101', courseName:'Pháp luật đại cương', group:'02', grader:'TS. Trần Thị B', status:'returned', returnDate:'2025-11-25', students:110, note:'Đã trả bài hoàn tất' },
      { id:6, courseCode:'ECON201', courseName:'Kinh tế chính trị', group:'01', grader:'PGS. Nguyễn Văn I', status:'preparing', returnDate:'', students:90, note:'Chuẩn bị chấm thi' },
      { id:7, courseCode:'HIST101', courseName:'Lịch sử Đảng', group:'03', grader:'TS. Lê Thị K', status:'error', returnDate:'', students:65, note:'Lỗi hệ thống nhập điểm' }
    ])
  };

  const gradingStatusMap = { grading:['#fef3c7','#b45309','Đang chấm'], done:['#dcfce7','#047857','Hoàn tất']};

  function createEl(tag, attrs={}, children=[]) { const el=document.createElement(tag); for(const k in attrs){ if(k==='style' && typeof attrs[k]==='object'){ Object.assign(el.style, attrs[k]); } else if(k.startsWith('on')&&typeof attrs[k]==='function'){ el.addEventListener(k.substring(2).toLowerCase(), attrs[k]); } else if(attrs[k]!=null) el.setAttribute(k, attrs[k]); } (Array.isArray(children)?children:[children]).forEach(c=>{ if(c==null)return; if(typeof c==='string') el.appendChild(document.createTextNode(c)); else el.appendChild(c); }); return el; }
  const fmtDate = iso => { if(!iso) return ''; try { return new Date(iso).toLocaleDateString('vi-VN'); }catch{return iso;} };
  function nextId(arr){ return arr.reduce((m,r)=>Math.max(m,r.id||0),0)+1; }

  function createStatusBadge(meta, label, onClick) {
    // Add icon based on status type
    let icon = '';
    const metaType = meta.type || meta.color || 'default';
    switch(metaType) {
      case 'success': icon = '✓ '; break;
      case 'primary': icon = '● '; break;  
      case 'warning': icon = '◐ '; break;
      case 'info': icon = '◑ '; break;
      case 'danger': icon = '✕ '; break;
      default: icon = '○ ';
    }
    
    const span = createEl('span', {class: `ex-status-badge ex-badge-${metaType}`}, icon + label);
    Object.assign(span.style, {
      background: meta.bg,
      color: meta.color,
      padding: '8px 14px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: '0.025em',
      cursor: onClick ? 'pointer' : 'default',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px',
      transition: 'all 0.3s ease',
      border: `1px solid ${meta.bg}`,
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      minWidth: 'fit-content'
    });
    
    if (onClick) {
      span.title = 'Nhấp để chuyển trạng thái';
      span.addEventListener('click', onClick);
      span.addEventListener('mouseenter', () => {
        span.style.transform = 'translateY(-2px) scale(1.05)';
        span.style.boxShadow = '0 6px 12px rgba(0,0,0,0.2)';
      });
      span.addEventListener('mouseleave', () => {
        span.style.transform = 'translateY(0) scale(1)';
        span.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
      });
    }
    
    return span;
  }

  function statusBadge(rec){ 
    const meta = STATUS_META[rec.status] || STATUS_META.prepare;
    return createStatusBadge(meta, meta.label, () => {
      const flowIdx = STATUS_FLOW.indexOf(rec.status);
      rec.status = STATUS_FLOW[(flowIdx + 1) % STATUS_FLOW.length];
      persist('plans'); 
      renderBody(); 
    });
  }

  function gradingBadge(rec){ 
    const meta = GRADING_META[rec.status] || GRADING_META.preparing;
    return createStatusBadge(meta, meta.label, () => {
      const currentIdx = GRADING_FLOW.indexOf(rec.status);
      if (currentIdx !== -1 && currentIdx < GRADING_FLOW.length - 1) {
        rec.status = GRADING_FLOW[currentIdx + 1];
      } else if (rec.status === 'error') {
        rec.status = 'preparing'; // Reset from error
      } else {
        rec.status = GRADING_FLOW[0]; // Loop back to start
      }
      persist('grading'); 
      renderBody(); 
    });
  }

  function createActionDropdown(recordKey, recordId) {
    const dropdown = createEl('div', {class: 'ex-action-dropdown'});
    const trigger = createEl('button', {
      class: 'ex-action-trigger',
      onClick: (e) => {
        e.stopPropagation();
        // Close other dropdowns
        document.querySelectorAll('.ex-action-dropdown.active').forEach(d => {
          if (d !== dropdown) d.classList.remove('active');
        });
        dropdown.classList.toggle('active');
      }
    }, '⋯');
    
    const menu = createEl('div', {class: 'ex-action-menu'});
    
    const editBtn = createEl('button', {
      class: 'ex-action-item',
      onClick: (e) => {
        e.stopPropagation();
        dropdown.classList.remove('active');
        editRecord(recordKey, recordId);
      }
    }, [createEl('i', {class: 'fas fa-edit'}), ' Sửa']);
    
    const deleteBtn = createEl('button', {
      class: 'ex-action-item ex-action-delete',
      onClick: (e) => {
        e.stopPropagation();
        dropdown.classList.remove('active');
        delRecord(recordKey, recordId);
      }
    }, [createEl('i', {class: 'fas fa-trash'}), ' Xóa']);
    
    menu.appendChild(editBtn);
    menu.appendChild(deleteBtn);
    dropdown.appendChild(trigger);
    dropdown.appendChild(menu);
    
    return dropdown;
  }

  function scheduleTypeBadge(examType) {
    const meta = examType === 'Giữa kỳ' ? COLOR_SYSTEM.warning : COLOR_SYSTEM.primary;
    return createStatusBadge(meta, examType);
  }

  function persist(key){ lsSave(KEYS[key], data[key]); }
  let currentTab = 'plans';
  let hostEl; let toolbarArea; let tableBody; let searchInput; let extraFilter1; let extraFilter2; let fileInput;

  function buildHeader(){ 
    const header = createEl('div',{class:'ex-module-header'}, [
      createEl('div',{class:'ex-header-row'}, [
        createEl('div', {}, [
          createEl('h2',{class:'ex-title'}, [createEl('i',{class:'fas fa-graduation-cap'}),' Công tác khảo thí']),
          createEl('p',{class:'ex-subtitle-text'}, 'Hệ thống quản lý thi cử và đánh giá học tập')
        ])
      ])
    ]);
    return header;
  }

  function buildStatusLegend() {
    const legend = createEl('div', {class: 'ex-status-legend'});
    const title = createEl('div', {class: 'ex-legend-title'}, 'Chú thích trạng thái:');
    legend.appendChild(title);
    
    const legendItems = createEl('div', {class: 'ex-legend-items'});
    
    Object.entries(COLOR_SYSTEM).forEach(([key, colorInfo]) => {
      const item = createEl('div', {class: 'ex-legend-item'});
      const badge = createStatusBadge(colorInfo, colorInfo.label.split('/')[0]);
      badge.style.fontSize = '10px';
      badge.style.padding = '3px 8px';
      item.appendChild(badge);
      legendItems.appendChild(item);
    });
    
    legend.appendChild(legendItems);
    return legend;
  }
  function buildTabs(){
    const tabs = [
      { id:'schedule', label:'📅 Lịch thi cả năm học', icon:'fas fa-calendar-alt', description:'Quản lý lịch thi các học phần'},
      { id:'grading', label:'📝 Chấm thi kết thúc HP', icon:'fas fa-clipboard-check', description:'Theo dõi tiến độ chấm thi'}
    ];
    // Nếu đang ở tab plans thì chuyển sang tab schedule mặc định
    if(currentTab==='plans') currentTab='schedule';
    const bar = createEl('div',{class:'ex-tabs'}, tabs.map(t=> {
      const tabBtn = createEl('button',{
        class:'ex-tab', 
        'data-tab':t.id, 
        onClick:()=>{ 
          if(currentTab!==t.id){ 
            currentTab=t.id; 
            updateActiveTabs(bar); 
            buildToolbar(); 
            buildTable(); 
            renderBody(); 
          } 
        }
      });
      
      const tabContent = createEl('div', {class:'ex-tab-content'}, [
        createEl('div', {class:'ex-tab-header'}, [
          createEl('i', {class:t.icon}),
          createEl('span', {class:'ex-tab-title'}, t.label.replace(/📅|📝/, '').trim())
        ]),
        createEl('div', {class:'ex-tab-description'}, t.description)
      ]);
      
      tabBtn.appendChild(tabContent);
      return tabBtn;
    }));
    updateActiveTabs(bar); return bar;
  }
  function updateActiveTabs(bar){ bar.querySelectorAll('.ex-tab').forEach(btn=>{ if(btn.getAttribute('data-tab')===currentTab) btn.classList.add('active'); else btn.classList.remove('active'); }); }

  function buildToolbar(){
    if(toolbarArea) toolbarArea.remove();
    toolbarArea = createEl('div',{class:'ex-toolbar'});
    
    // Row 1: Search and filters
    const filterRow = createEl('div',{class:'ex-filter-row'});
    searchInput = createEl('input',{
      type:'text',
      placeholder:'🔍 Tìm kiếm nhanh...',
      class:'ex-search'
    });
    searchInput.addEventListener('input', renderBody);
    filterRow.appendChild(searchInput);

    // Enhanced filters for each tab
    if(currentTab==='plans'){
      // Course filter
      const courses = Array.from(new Set(data.plans.map(r=> r.courseCode).filter(Boolean))).sort();
      extraFilter1 = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'📚 Học phần (Tất cả)'), 
        ...courses.map(c=> createEl('option',{value:c}, c))
      ]);
      extraFilter1.addEventListener('change', renderBody);
      filterRow.appendChild(extraFilter1);
      
      // Group filter
      const groups = Array.from(new Set(data.plans.map(r=> r.group).filter(Boolean))).sort();
      extraFilter2 = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'👥 Lớp (Tất cả)'), 
        ...groups.map(g=> createEl('option',{value:g}, 'Lớp '+g))
      ]);
      extraFilter2.addEventListener('change', renderBody);
      filterRow.appendChild(extraFilter2);
      
      // Instructor filter
      const instructors = Array.from(new Set(data.plans.map(r=> r.instructor).filter(Boolean))).sort();
      const instructorFilter = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'👨‍🏫 Giảng viên (Tất cả)'), 
        ...instructors.map(i=> createEl('option',{value:i}, i))
      ]);
      instructorFilter.addEventListener('change', renderBody);
      filterRow.appendChild(instructorFilter);
      window.plansInstructorFilter = instructorFilter;
      
      // Status filter
      const statusFilter = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'📊 Trạng thái (Tất cả)'), 
        ...STATUS_FLOW.map(s=> createEl('option',{value:s}, STATUS_META[s].label))
      ]);
      statusFilter.addEventListener('change', renderBody);
      filterRow.appendChild(statusFilter);
      window.statusFilter = statusFilter;
      
    } else if(currentTab==='schedule'){
      // Year filter
      const years = Array.from(new Set(data.schedule.map(r=> (r.date||'').slice(0,4)))).filter(Boolean).sort();
      extraFilter1 = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'📅 Năm (Tất cả)'), 
        ...years.map(y=> createEl('option',{value:y}, y))
      ]);
      extraFilter1.addEventListener('change', renderBody);
      filterRow.appendChild(extraFilter1);
      
      // Exam type filter
      const examTypes = ['Giữa kỳ', 'Cuối kỳ'];
      extraFilter2 = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'📝 Loại thi (Tất cả)'), 
        ...examTypes.map(t=> createEl('option',{value:t}, t))
      ]);
      extraFilter2.addEventListener('change', renderBody);
      filterRow.appendChild(extraFilter2);
      
      // Course filter
      const courses = Array.from(new Set(data.schedule.map(r=> r.courseCode).filter(Boolean))).sort();
      const courseFilter = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'📚 Học phần (Tất cả)'), 
        ...courses.map(c=> createEl('option',{value:c}, c))
      ]);
      courseFilter.addEventListener('change', renderBody);
      filterRow.appendChild(courseFilter);
      window.courseFilter = courseFilter;
      
      // Group filter
      const groups = Array.from(new Set(data.schedule.map(r=> r.group).filter(Boolean))).sort();
      const groupFilter = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'👥 Lớp (Tất cả)'), 
        ...groups.map(g=> createEl('option',{value:g}, 'Lớp '+g))
      ]);
      groupFilter.addEventListener('change', renderBody);
      filterRow.appendChild(groupFilter);
      window.groupFilter = groupFilter;
      
      // Instructor filter
      const instructors = Array.from(new Set([...data.schedule.map(r=> r.examMaker), ...data.schedule.map(r=> r.answerMaker)].filter(Boolean))).sort();
      const instructorFilter = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'👨‍🏫 Giảng viên (Tất cả)'), 
        ...instructors.map(i=> createEl('option',{value:i}, i))
      ]);
      instructorFilter.addEventListener('change', renderBody);
      filterRow.appendChild(instructorFilter);
      window.instructorFilter = instructorFilter;
      
    } else if(currentTab==='grading'){
      // Course filter
      const courses = Array.from(new Set(data.grading.map(r=> r.courseCode).filter(Boolean))).sort();
      extraFilter1 = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'📚 Học phần (Tất cả)'), 
        ...courses.map(c=> createEl('option',{value:c}, c))
      ]);
      extraFilter1.addEventListener('change', renderBody);
      filterRow.appendChild(extraFilter1);
      
      // Group filter
      const groups = Array.from(new Set(data.grading.map(r=> r.group).filter(Boolean))).sort();
      extraFilter2 = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'👥 Lớp (Tất cả)'), 
        ...groups.map(g=> createEl('option',{value:g}, 'Lớp '+g))
      ]);
      extraFilter2.addEventListener('change', renderBody);
      filterRow.appendChild(extraFilter2);
      
      // Grader filter
      const graders = Array.from(new Set(data.grading.map(r=> r.grader).filter(Boolean))).sort();
      const graderFilter = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'👨‍💼 Cán bộ chấm (Tất cả)'), 
        ...graders.map(g=> createEl('option',{value:g}, g))
      ]);
      graderFilter.addEventListener('change', renderBody);
      filterRow.appendChild(graderFilter);
      window.graderFilter = graderFilter;
      
      // Status filter
      const statusFilter = createEl('select',{class:'ex-filter'}, [
        createEl('option',{value:''},'📊 Trạng thái (Tất cả)'),
        ...Object.keys(GRADING_META).map(s=> createEl('option',{value:s}, GRADING_META[s].label))
      ]);
      statusFilter.addEventListener('change', renderBody);
      filterRow.appendChild(statusFilter);
      window.gradingStatusFilter = statusFilter;
    }
    
    // Sort controls
    const sortSelect = createEl('select',{class:'ex-filter'}, [
      createEl('option',{value:'date-asc'},'📅 Ngày ↑'),
      createEl('option',{value:'date-desc'},'📅 Ngày ↓'),
      createEl('option',{value:'status-asc'},'📊 Trạng thái A-Z'),
      createEl('option',{value:'course-asc'},'📚 Học phần A-Z')
    ]);
    sortSelect.addEventListener('change', renderBody);
    filterRow.appendChild(sortSelect);
    window.sortSelect = sortSelect;
    
    toolbarArea.appendChild(filterRow);
    
    // Row 2: Action buttons
    const actionRow = createEl('div',{class:'ex-action-row'});

    
    // Action buttons
    if(currentTab!=='grading'){ 
      actionRow.appendChild(createEl('button',{class:'ex-btn ex-btn-primary', onClick:()=> addRecord()}, [createEl('i',{class:'fas fa-plus'}), ' Thêm'])); 
    } else {
      actionRow.appendChild(createEl('button',{class:'ex-btn ex-btn-primary', onClick:()=> addRecord()}, [createEl('i',{class:'fas fa-plus'}), ' Thêm bài chấm'])); 
    }
    if(window.XLSX) {
      actionRow.appendChild(createEl('button',{class:'ex-btn ex-btn-success', onClick:exportExcel}, [createEl('i',{class:'fas fa-file-excel'}), ' Xuất Excel']));
    }
    actionRow.appendChild(createEl('button',{class:'ex-btn ex-btn-danger', onClick:exportPdf}, [createEl('i',{class:'fas fa-file-pdf'}), ' Xuất PDF']));
    actionRow.appendChild(createEl('button',{class:'ex-btn ex-btn-info', onClick:()=> printTable()}, [createEl('i',{class:'fas fa-print'}), ' In']));
    
    // Hidden file input for import
    if(currentTab==='plans' || currentTab==='schedule'){ 
      fileInput = createEl('input',{type:'file',style:'display:none',accept:'.xlsx,.xls'}); 
      fileInput.addEventListener('change', e=>{ const f=e.target.files[0]; if(f) importExcel(f); fileInput.value=''; }); 
      actionRow.appendChild(createEl('button',{class:'ex-btn ex-btn-secondary', onClick:()=> fileInput.click()}, [createEl('i',{class:'fas fa-upload'}), ' Nhập Excel'])); 
      actionRow.appendChild(fileInput); 
    }
    
    // Clear filters button
    actionRow.appendChild(createEl('button',{class:'ex-btn ex-btn-outline', onClick:clearFilters}, [createEl('i',{class:'fas fa-times'}), ' Xóa bộ lọc']));
    
    actionRow.appendChild(createEl('span',{style:'font-size:11px;color:#64748b;margin-left:auto'}, 'v '+VERSION));
    
    toolbarArea.appendChild(actionRow);
    hostEl.querySelector('.ex-wrap').appendChild(toolbarArea);
  }

  function buildTable(){ const old = hostEl.querySelector('.ex-table-wrapper'); if(old) old.remove();
  const wrap = createEl('div',{class:'ex-table-wrapper'}); const table=createEl('table',{class:'ex-table'}); const thead=createEl('thead'); tableBody=createEl('tbody');
    let headers=[];
    if(currentTab==='plans') headers=['Kỳ thi','Mã','Học phần','Nhóm','Sĩ số','Hình thức','Trạng thái','Ngày','Giảng viên','Thao tác'];
    else if(currentTab==='schedule') headers=['Tên học phần','Mã môn','Lớp','Hình thức thi','SL sinh viên','GV ra đề','GV làm đáp án','Ngày thi','Loại thi','Thao tác'];
    else headers=['Học phần','Mã môn','Lớp','Cán bộ chấm thi','Trạng thái','Ngày trả bài','SL SV','Thao tác'];
    thead.appendChild(createEl('tr',{}, headers.map(h=> createEl('th',{}, h))));
  table.appendChild(thead); table.appendChild(tableBody);
  // Add tab-specific class for column width styling
  table.classList.add('ex-table-'+currentTab);
  wrap.appendChild(table); hostEl.querySelector('.ex-wrap').appendChild(wrap);
  // After table build, inject global action menu (once)
  setTimeout(()=> wireExamRowMenus(),0);
  }

  function filterAndSort(){ 
    const q=(searchInput?.value||'').trim().toLowerCase(); 
    let list=data[currentTab]; 
    if(!list) return []; 
    
    // Apply filters
    if(currentTab==='plans'){ 
      const courseFilter = extraFilter1?.value||'';
      const groupFilter = extraFilter2?.value||'';
      const instructorFilter = window.plansInstructorFilter?.value||'';
      const statusFilter = window.statusFilter?.value||'';
      list=list.filter(r=> {
        const matchesSearch = !q || [r.exam,r.courseCode,r.courseName,r.group,r.instructor].some(v=>(v||'').toLowerCase().includes(q));
        const matchesCourse = !courseFilter || r.courseCode === courseFilter;
        const matchesGroup = !groupFilter || r.group === groupFilter;
        const matchesInstructor = !instructorFilter || r.instructor === instructorFilter;
        const matchesStatus = !statusFilter || r.status === statusFilter;
        return matchesSearch && matchesCourse && matchesGroup && matchesInstructor && matchesStatus;
      });
    }
    else if(currentTab==='schedule'){ 
      const yearFilter = extraFilter1?.value||''; 
      const examTypeFilter = extraFilter2?.value||'';
      const courseFilter = window.courseFilter?.value||'';
      const groupFilter = window.groupFilter?.value||'';
      const instructorFilter = window.instructorFilter?.value||'';
      list=list.filter(r=> {
        const matchesSearch = !q || [r.courseCode,r.courseName,r.group,r.examMaker,r.answerMaker].some(v=>(v||'').toLowerCase().includes(q));
        const matchesYear = !yearFilter || r.date.startsWith(yearFilter);
        const matchesExamType = !examTypeFilter || r.examType === examTypeFilter;
        const matchesCourse = !courseFilter || r.courseCode === courseFilter;
        const matchesGroup = !groupFilter || r.group === groupFilter;
        const matchesInstructor = !instructorFilter || [r.examMaker, r.answerMaker].some(v=> (v||'').includes(instructorFilter));
        return matchesSearch && matchesYear && matchesExamType && matchesCourse && matchesGroup && matchesInstructor;
      });
    }
    else if(currentTab==='grading'){ 
      const courseFilter = extraFilter1?.value||'';
      const groupFilter = extraFilter2?.value||'';
      const graderFilter = window.graderFilter?.value||'';
      const statusFilter = window.gradingStatusFilter?.value||'';
      list=list.filter(r=> {
        const matchesSearch = !q || [r.courseName,r.courseCode,r.group,r.grader].some(v=>(v||'').toLowerCase().includes(q));
        const matchesCourse = !courseFilter || r.courseCode === courseFilter;
        const matchesGroup = !groupFilter || r.group === groupFilter;
        const matchesGrader = !graderFilter || r.grader === graderFilter;
        const matchesStatus = !statusFilter || r.status === statusFilter;
        return matchesSearch && matchesCourse && matchesGroup && matchesGrader && matchesStatus;
      });
    }
    
    // Apply sorting
    const sortValue = window.sortSelect?.value || 'date-asc';
    const [sortField, sortDir] = sortValue.split('-');
    
    list.sort((a, b) => {
      let aVal, bVal;
      
      switch(sortField) {
        case 'date':
          aVal = a.date || a.deadline || '1900-01-01';
          bVal = b.date || b.deadline || '1900-01-01';
          break;
        case 'status':
          if(currentTab === 'grading') {
            const statusOrder = {'preparing': 1, 'graded-first': 2, 'checking': 3, 'entering-scores': 4, 'uploading-scores': 5, 'returned': 6, 'error': 7};
            aVal = statusOrder[a.status] || 0;
            bVal = statusOrder[b.status] || 0;
          } else {
            const statusOrder = {'prepare': 1, 'roomed': 2, 'assigned': 3, 'tested': 4, 'graded': 5};
            aVal = statusOrder[a.status] || 0;
            bVal = statusOrder[b.status] || 0;
          }
          break;
        case 'course':
          aVal = a.courseCode || '';
          bVal = b.courseCode || '';
          break;
        default:
          aVal = a.date || a.deadline || '';
          bVal = b.date || b.deadline || '';
      }
      
      if (sortDir === 'desc') {
        return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
      } else {
        return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
      }
    });
    
    return list;
  }

  /** Exam row popup action menu (shares style with schedules but independent) */
  function wireExamRowMenus(){
    if(wireExamRowMenus._wired) return;
    wireExamRowMenus._wired = true;
    // Ensure a style block exists (in case schedules stylesheet not loaded on this page)
    if(!document.getElementById('global-row-menu-style')){
      const st=document.createElement('style'); st.id='global-row-menu-style'; st.textContent=`
        .row-action-menu, .exam-row-menu{position:fixed;top:0;left:0;display:none;min-width:190px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;z-index:2147483647;box-shadow:0 18px 40px -10px rgba(0,0,0,.35),0 6px 20px -4px rgba(0,0,0,.25);padding:6px 0;font-family:system-ui,sans-serif;font-size:13px;}
        .exam-row-menu.open{display:block;animation:fadeExam .16s ease;}
        .exam-row-menu button{width:100%;background:none;border:0;text-align:left;padding:8px 14px;display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;color:#334155;font-weight:500;}
        .exam-row-menu button:hover{background:#f1f5f9;}
        .exam-row-menu button.danger{color:#b91c1c;}
        .exam-row-menu button.danger:hover{background:#fee2e2;}
        @keyframes fadeExam{from{opacity:0;transform:translateY(-4px) scale(.96);}to{opacity:1;transform:translateY(0) scale(1);}}
      `; document.head.appendChild(st);
    }
    let menu=document.getElementById('exam-row-action-menu');
    if(!menu){
      menu=document.createElement('div');
      menu.id='exam-row-action-menu';
      menu.className='exam-row-menu';
      menu.innerHTML=`<button data-act="view"><i class="fas fa-eye"></i> Xem chi tiết</button>
        <button data-act="edit"><i class="fas fa-edit"></i> Sửa</button>
        <button data-act="duplicate"><i class="fas fa-copy"></i> Nhân bản</button>
        <button data-act="delete" class="danger"><i class="fas fa-trash"></i> Xóa</button>`;
      document.body.appendChild(menu);
    }
    let currentBtn=null;
    const close=()=>{menu.classList.remove('open');menu.style.display='none';currentBtn?.setAttribute('aria-expanded','false');currentBtn=null;};
    document.addEventListener('click',e=>{ if(menu.classList.contains('open')){ if(!menu.contains(e.target) && !currentBtn?.contains(e.target)) close(); }});
    document.addEventListener('keydown',e=>{ if(e.key==='Escape' && menu.classList.contains('open')) close(); });
    const position=(btn)=>{
      menu.style.display='block'; // ensure measurable
      // measure after display
      const r=btn.getBoundingClientRect();
      const mw=menu.offsetWidth; const mh=menu.offsetHeight;
      let top = r.bottom + 4; // viewport coords (no scroll yet)
      let left = r.right - mw; // align right edges
      const margin=8;
      // Flip if bottom overflow
      if(top + mh + margin > window.innerHeight){ top = r.top - mh - 6; }
      if(left < margin) left = margin;
      // If still off right side, nudge left
      if(left + mw + margin > window.innerWidth) left = window.innerWidth - mw - margin;
      // Apply using fixed positioning (viewport coordinates)
      menu.style.top = top + 'px';
      menu.style.left = left + 'px';
    };
    // Attach button to last header cell each row (Thao tác)
    const ensureButtons=()=>{
      tableBody.querySelectorAll('tr').forEach(tr=>{
        let last=tr.lastElementChild; if(!last) return; if(last.querySelector('.exam-more-btn')) return;
        last.style.position='relative';
        const btn=document.createElement('button'); btn.type='button'; btn.className='exam-more-btn'; btn.setAttribute('aria-label','Menu'); btn.textContent='⋮';
        btn.style.cssText='background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px;cursor:pointer;font-size:14px;';
        last.appendChild(btn);
  btn.addEventListener('click',e=>{ e.stopPropagation(); if(currentBtn===btn && menu.classList.contains('open')){ close(); return; } currentBtn=btn; position(btn); void menu.offsetHeight; menu.classList.add('open'); btn.setAttribute('aria-expanded','true'); });
      });
    };
    ensureButtons();
    // Re-ensure after each data refresh
    const mo=new MutationObserver(()=>ensureButtons());
    mo.observe(tableBody,{childList:true,subtree:false});
    menu.addEventListener('click',e=>{ const b=e.target.closest('button[data-act]'); if(!b) return; const act=b.getAttribute('data-act'); if(!currentBtn) return; 
      const btnRef=currentBtn; const tr=btnRef.closest('tr'); const id=tr?.dataset?.id; close(); if(!tr||!id) return; let list=data[currentTab];
      const idx = list.findIndex(r=> String(r.id)===String(id)); if(idx<0) return; const record=list[idx]; if(!record) return;
      if(act==='delete'){
        if(confirm('Xóa mục này?')){ list.splice(idx,1); persist(currentTab); renderBody(); }
      } else if(act==='edit'){
        openExamRecordModal('edit', record, idx);
      } else if(act==='duplicate'){
        openExamRecordModal('duplicate', record, idx);
      } else if(act==='view'){
        openExamRecordModal('view', record, idx);
      }
    });
  }

  /* Modal UI for view / edit / duplicate exam records (schedule & grading tabs) */
  function ensureExamModalStyles(){ if(document.getElementById('exam-modal-style')) return; const st=document.createElement('style'); st.id='exam-modal-style'; st.textContent=`
    .exam-modal-backdrop{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);z-index:2147483000;padding:24px;}
    .exam-modal{background:#fff;border-radius:20px;max-width:640px;width:100%;box-shadow:0 30px 60px -15px rgba(0,0,0,.4),0 18px 36px -10px rgba(0,0,0,.3);font-family:system-ui,sans-serif;animation:examPop .22s ease;display:flex;flex-direction:column;max-height:100%;}
    @keyframes examPop{from{opacity:0;transform:translateY(12px) scale(.95);}to{opacity:1;transform:translateY(0) scale(1);} }
    .exam-modal header{padding:20px 26px 12px;font-weight:600;font-size:20px;display:flex;gap:12px;align-items:center;}
    .exam-modal header .label-pill{background:#e2e8f0;color:#334155;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;}
    .exam-modal .modal-body{padding:4px 26px 22px;overflow:auto;}
    .exam-form-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px;margin-top:8px;}
    .exam-form-grid .field{display:flex;flex-direction:column;gap:4px;}
    .exam-form-grid label{font-size:11px;font-weight:600;letter-spacing:.05em;color:#475569;text-transform:uppercase;}
    .exam-form-grid input,.exam-form-grid select,.exam-form-grid textarea{border:1px solid #cbd5e1;border-radius:10px;padding:8px 10px;font:inherit;background:#f8fafc;min-height:38px;resize:vertical;}
    .exam-form-grid input:focus,.exam-form-grid select:focus,.exam-form-grid textarea:focus{outline:2px solid #2563eb;outline-offset:1px;background:#fff;}
    .exam-modal footer{display:flex;gap:10px;padding:16px 26px;border-top:1px solid #e2e8f0;background:#f8fafc;border-radius:0 0 20px 20px;}
    .exam-btn{border:0;border-radius:12px;padding:10px 18px;font-weight:600;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;}
    .exam-btn.primary{background:#2563eb;color:#fff;}
    .exam-btn.secondary{background:#e2e8f0;color:#334155;}
    .exam-btn.danger{background:#dc2626;color:#fff;}
    .exam-view-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin-top:12px;}
    .exam-view-item{background:#f1f5f9;border:1px solid #e2e8f0;border-radius:14px;padding:10px 14px;display:flex;flex-direction:column;gap:4px;}
    .exam-view-item span.label{font-size:11px;font-weight:600;color:#475569;letter-spacing:.05em;text-transform:uppercase;}
    .exam-view-item span.value{font-size:14px;font-weight:500;color:#0f172a;word-break:break-word;}
    @media (max-width:640px){ .exam-modal{border-radius:0;max-width:none;height:100%;} .exam-modal-backdrop{padding:0;} }
  `; document.head.appendChild(st); }

  function openExamRecordModal(mode, record, idx){ ensureExamModalStyles(); const existing=document.getElementById('exam-record-modal'); if(existing) existing.remove(); const backdrop=document.createElement('div'); backdrop.className='exam-modal-backdrop'; backdrop.id='exam-record-modal'; backdrop.tabIndex=-1;
    const modal=document.createElement('div'); modal.className='exam-modal';
    const titleBase = currentTab==='schedule' ? 'Lịch thi' : 'Chấm thi';
    const title = mode==='view' ? 'Chi tiết '+titleBase : (mode==='edit'?'Chỉnh sửa '+titleBase:(mode==='duplicate'?'Nhân bản '+titleBase:''));
    modal.innerHTML=`<header><div style="flex:1">${title}</div><span class="label-pill">${currentTab}</span></header><div class="modal-body"></div>`;
    const body=modal.querySelector('.modal-body');
    if(mode==='view'){
      body.appendChild(buildViewGrid(record));
    } else {
      body.appendChild(buildEditForm(record, mode==='duplicate'));
    }
    const footer=document.createElement('footer');
    if(mode==='view'){
      const editBtn=btn('Sửa','primary',()=>{ swapToEdit(false); });
      const dupBtn=btn('Nhân bản','secondary',()=>{ swapToEdit(true); });
      const closeBtn=btn('Đóng','secondary',closeModal);
      footer.append(editBtn,dupBtn,closeBtn);
    } else {
      const saveBtn=btn('Lưu','primary',handleSave);
      const cancelBtn=btn('Hủy','secondary',closeModal);
      footer.append(saveBtn,cancelBtn);
    }
    modal.appendChild(footer);
    backdrop.appendChild(modal); document.body.appendChild(backdrop); setTimeout(()=>backdrop.focus(),0);
    function btn(label,cls,fn){ const b=document.createElement('button'); b.type='button'; b.className='exam-btn '+cls; b.textContent=label; b.onclick=fn; return b; }
    function closeModal(){ backdrop.remove(); }
    backdrop.addEventListener('click',e=>{ if(e.target===backdrop) closeModal(); });
    document.addEventListener('keydown', escHandler); function escHandler(e){ if(e.key==='Escape'){ closeModal(); document.removeEventListener('keydown',escHandler); } }
    function swapToEdit(duplicate){ body.innerHTML=''; body.appendChild(buildEditForm(duplicate?{...record,id:undefined}:record, duplicate)); footer.innerHTML=''; const saveBtn=btn('Lưu','primary',()=>handleSave(duplicate)); const cancelBtn=btn('Hủy','secondary',closeModal); footer.append(saveBtn,cancelBtn); }
    function handleSave(duplicateFlag){ const form=body.querySelector('form'); if(!form) return; const fd=new FormData(form); const obj={}; fd.forEach((v,k)=> obj[k]=v.trim()); // map fields
      if(currentTab==='schedule'){ obj.students=parseInt(obj.students||'0',10)||0; }
      if(currentTab==='grading'){ obj.students=parseInt(obj.students||'0',10)||0; }
      if(mode==='edit' && !duplicateFlag){ Object.assign(record,obj); persist(currentTab); }
      else { // duplicate
        const list=data[currentTab]; const copy={...obj}; copy.id=nextId(list); list.push(copy); persist(currentTab); }
      renderBody(); closeModal(); }
  }

  function buildViewGrid(record){ const wrap=document.createElement('div'); wrap.className='exam-view-grid'; const mappings = currentTab==='schedule' ? [
      ['Ngày thi','date'],['Buổi','slot'],['Mã môn','courseCode'],['Học phần','courseName'],['Lớp','group'],['Hình thức','method'],['Sĩ số','students'],['GV ra đề','examMaker'],['GV đáp án','answerMaker'],['Loại thi','examType'],['Phòng','room'],['Ghi chú','note']]
      : [['Mã môn','courseCode'],['Học phần','courseName'],['Lớp','group'],['Cán bộ chấm','grader'],['Trạng thái','status'],['Sĩ số','students'],['Ngày trả bài','returnDate'],['Ghi chú','note']];
    mappings.forEach(([label,key])=>{ const item=document.createElement('div'); item.className='exam-view-item'; item.innerHTML=`<span class='label'>${label}</span><span class='value'>${escapeHtml(record[key] ?? '')}</span>`; wrap.appendChild(item); }); return wrap; }

  function buildEditForm(record, isDuplicate){ const form=document.createElement('form'); form.className='exam-form-grid'; const fields = currentTab==='schedule' ? [
      f('courseName','Tên học phần','text',record.courseName||''),
      f('courseCode','Mã môn','text',record.courseCode||''),
      f('group','Lớp','text',record.group||''),
      f('method','Hình thức','text',record.method||''),
      f('students','SL SV','number',record.students||''),
      f('examMaker','GV ra đề','text',record.examMaker||''),
      f('answerMaker','GV đáp án','text',record.answerMaker||''),
      f('date','Ngày thi','date',record.date||''),
      sel('examType','Loại thi',['Giữa kỳ','Cuối kỳ'],record.examType||'Cuối kỳ'),
      sel('slot','Buổi',['Sáng','Chiều','Tối'],record.slot||'Sáng'),
      f('room','Phòng','text',record.room||''),
      ta('note','Ghi chú',record.note||'')
    ] : [
      f('courseName','Tên học phần','text',record.courseName||''),
      f('courseCode','Mã môn','text',record.courseCode||''),
      f('group','Lớp','text',record.group||''),
      f('grader','Cán bộ chấm','text',record.grader||''),
      sel('status','Trạng thái',['preparing','graded-first','checking','entering-scores','uploading-scores','returned','error'],record.status||'preparing'),
      f('students','SL SV','number',record.students||''),
      f('returnDate','Ngày trả bài','date',record.returnDate||''),
      ta('note','Ghi chú',record.note||'')
    ];
    fields.forEach(el=> form.appendChild(el)); return form; }

  function f(name,label,type,val){ const w=document.createElement('div'); w.className='field'; w.innerHTML=`<label>${label}</label><input name='${name}' type='${type}' value='${escapeAttr(val)}' ${type!=='number'?'':'min="0"'} />`; return w; }
  function ta(name,label,val){ const w=document.createElement('div'); w.className='field'; w.innerHTML=`<label>${label}</label><textarea name='${name}' rows='2'>${escapeHtml(val)}</textarea>`; return w; }
  function sel(name,label,options,value){ const w=document.createElement('div'); w.className='field'; w.innerHTML=`<label>${label}</label><select name='${name}'>${options.map(o=>`<option value='${escapeAttr(o)}' ${o===value?'selected':''}>${o}</option>`).join('')}</select>`; return w; }
  function escapeHtml(str){ return String(str).replace(/[&<>"']/g,s=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[s])); }
  function escapeAttr(str){ return escapeHtml(str).replace(/"/g,'&quot;'); }

  function renderBody(){ if(!tableBody) return; tableBody.innerHTML=''; const rows=filterAndSort(); rows.forEach(r=>{ const tr=createEl('tr'); tr.dataset.id = r.id; if(currentTab==='plans'){ 
      tr.appendChild(createEl('td',{}, r.exam||''));
      tr.appendChild(createEl('td',{}, r.courseCode||''));
      tr.appendChild(createEl('td',{}, r.courseName||''));
      tr.appendChild(createEl('td',{}, r.group||''));
      tr.appendChild(createEl('td',{}, String(r.students||'')));
      tr.appendChild(createEl('td',{}, r.method||''));
      
      // Status badge with enhanced styling
      const statusTd = createEl('td');
      const badge = statusBadge(r);
      statusTd.appendChild(badge);
      tr.appendChild(statusTd);
      
      tr.appendChild(createEl('td',{}, fmtDate(r.date)));
      tr.appendChild(createEl('td',{}, r.instructor||''));
      
  // Action cell (ellipsis button injected later by wireExamRowMenus)
  const actionTd = createEl('td');
  tr.appendChild(actionTd);
    }
    else if(currentTab==='schedule'){ 
      tr.appendChild(createEl('td',{}, r.courseName)); 
      tr.appendChild(createEl('td',{}, r.courseCode)); 
      tr.appendChild(createEl('td',{}, r.group)); 
      tr.appendChild(createEl('td',{}, r.method||'')); 
      tr.appendChild(createEl('td',{}, String(r.students||''))); 
      tr.appendChild(createEl('td',{}, r.examMaker||'')); 
      tr.appendChild(createEl('td',{}, r.answerMaker||'')); 
      tr.appendChild(createEl('td',{}, fmtDate(r.date))); 
      
      // Exam type badge
      const examTypeTd = createEl('td');
      const examTypeBadge = scheduleTypeBadge(r.examType || '');
      examTypeTd.appendChild(examTypeBadge);
      tr.appendChild(examTypeTd);
      
  // Action cell (ellipsis button injected later by wireExamRowMenus)
  const actionTd = createEl('td');
  tr.appendChild(actionTd);
    }
    else { 
      tr.appendChild(createEl('td',{}, r.courseName||'')); 
      tr.appendChild(createEl('td',{}, r.courseCode||'')); 
      tr.appendChild(createEl('td',{}, r.group||'')); 
      tr.appendChild(createEl('td',{}, r.grader||'')); 
      
      // Status badge
      const statusTd = createEl('td');
      const badge = gradingBadge(r);
      statusTd.appendChild(badge);
      tr.appendChild(statusTd);
      
      tr.appendChild(createEl('td',{}, fmtDate(r.returnDate))); 
      tr.appendChild(createEl('td',{}, String(r.students||''))); 
      
  // Action cell (ellipsis button injected later by wireExamRowMenus)
  const actionTd = createEl('td');
  tr.appendChild(actionTd);
    }
    tableBody.appendChild(tr); });
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', () => {
      document.querySelectorAll('.ex-action-dropdown.active').forEach(d => {
        d.classList.remove('active');
      });
    });
  }

  function addRecord(){ if(currentTab==='plans'){ const rec = promptPlan(); if(!rec) return; rec.id=nextId(data.plans); data.plans.push(rec); persist('plans'); }
    else if(currentTab==='schedule'){ const rec=promptSchedule(); if(!rec)return; rec.id=nextId(data.schedule); data.schedule.push(rec); persist('schedule'); }
    else if(currentTab==='grading'){ const rec=promptGrading(); if(!rec)return; rec.id=nextId(data.grading); data.grading.push(rec); persist('grading'); }
    renderBody(); }

  function editRecord(key,id){ const arr=data[key]; const rec=arr.find(x=>x.id===id); if(!rec) return; let updated; if(key==='plans') updated=promptPlan(rec); else if(key==='schedule') updated=promptSchedule(rec); else if(key==='grading') updated=promptGrading(rec); if(!updated) return; Object.assign(rec, updated); persist(key); renderBody(); }
  function delRecord(key,id){ if(!confirm('Xóa bản ghi?')) return; data[key]=data[key].filter(x=>x.id!==id); persist(key); renderBody(); }

  function promptPlan(base={}){ 
    const exam=prompt('Tên kỳ thi', base.exam||''); if(exam==null) return null; 
    const courseCode=prompt('Mã học phần', base.courseCode||''); if(courseCode==null) return null; 
    const courseName=prompt('Tên học phần', base.courseName||''); if(courseName==null) return null; 
    const group=prompt('Nhóm/Lớp', base.group||''); if(group==null) return null; 
    const students=parseInt(prompt('Sĩ số', base.students||'0')||'0',10)||0; 
    const method=prompt('Hình thức', base.method||''); if(method==null) return null; 
    const instructor=prompt('Giảng viên', base.instructor||''); if(instructor==null) return null;
    const date=prompt('Ngày thi (YYYY-MM-DD)', base.date||''); if(date==null) return null; 
    return { exam, courseCode, courseName, group, students, method, instructor, date, status: base.status||'prepare' }; 
  }
  function promptSchedule(base={}){ 
    const courseName=prompt('Tên học phần', base.courseName||''); if(courseName==null) return null; 
    const courseCode=prompt('Mã môn học', base.courseCode||''); if(courseCode==null) return null; 
    const group=prompt('Lớp', base.group||''); if(group==null) return null; 
    const method=prompt('Hình thức thi (Tự luận/Trắc nghiệm/Vấn đáp)', base.method||''); if(method==null) return null; 
    const students=parseInt(prompt('Số lượng sinh viên', base.students||'0')||'0',10)||0;
    const examMaker=prompt('Giảng viên ra đề', base.examMaker||''); if(examMaker==null) return null; 
    const answerMaker=prompt('Giảng viên làm đáp án', base.answerMaker||''); if(answerMaker==null) return null; 
    const date=prompt('Ngày thi (YYYY-MM-DD)', base.date||''); if(date==null) return null; 
    const examType=prompt('Loại thi (Giữa kỳ/Cuối kỳ)', base.examType||'Cuối kỳ'); if(examType==null) return null;
    const slot=prompt('Buổi thi (Sáng/Chiều/Tối)', base.slot||'Sáng'); if(slot==null) return null;
    const room=prompt('Phòng thi', base.room||''); if(room==null) return null;
    const note=prompt('Ghi chú', base.note||'') || '';
    return { courseName, courseCode, group, method, students, examMaker, answerMaker, date, examType, slot, room, note }; 
  }
  function promptGrading(base={}){ 
    const courseName=prompt('Tên học phần', base.courseName||''); if(courseName==null) return null; 
    const courseCode=prompt('Mã học phần', base.courseCode||''); if(courseCode==null) return null; 
    const group=prompt('Lớp', base.group||''); if(group==null) return null; 
    const grader=prompt('Cán bộ chấm thi', base.grader||''); if(grader==null) return null; 
    const students=parseInt(prompt('Số lượng sinh viên', base.students||'0')||'0',10)||0; 
    const returnDate=prompt('Ngày trả bài (YYYY-MM-DD, để trống nếu chưa trả)', base.returnDate||'') || ''; 
    const note=prompt('Ghi chú', base.note||'') || '';
    const status = base.status || 'preparing';
    return { courseName, courseCode, group, grader, students, returnDate, note, status }; 
  }

  function exportExcel(){ if(!window.XLSX){ alert('Thiếu thư viện XLSX'); return; } let rows; let sheetName; if(currentTab==='plans'){ 
      rows=data.plans.map(r=>({
        'Kỳ thi':r.exam,
        'Mã HP':r.courseCode,
        'Tên học phần':r.courseName,
        'Nhóm':r.group,
        'Sĩ số':r.students,
        'Hình thức':r.method,
        'Trạng thái':STATUS_META[r.status]?.label||r.status,
        'Ngày thi':r.date,
        'Giảng viên':r.instructor
      })); 
      sheetName='Plans'; 
    }
    else if(currentTab==='schedule'){ 
      rows=data.schedule.map(r=>({
        'Tên học phần': r.courseName,
        'Mã môn': r.courseCode,
        'Lớp': r.group,
        'Hình thức thi': r.method,
        'SL sinh viên': r.students,
        'GV ra đề': r.examMaker,
        'GV làm đáp án': r.answerMaker,
        'Ngày thi': r.date,
        'Loại thi': r.examType,
        'Buổi': r.slot,
        'Phòng': r.room,
        'Ghi chú': r.note
      })); 
      sheetName='Schedule'; 
    }
    else { 
      rows=data.grading.map(r=>({
        'Học phần': r.courseName,
        'Mã môn': r.courseCode,
        'Lớp': r.group,
        'Cán bộ chấm thi': r.grader,
        'Trạng thái': GRADING_META[r.status]?.label || r.status,
        'Ngày trả bài': r.returnDate,
        'SL sinh viên': r.students,
        'Ghi chú': r.note
      })); 
      sheetName='Grading'; 
    }
    const ws=XLSX.utils.json_to_sheet(rows); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, sheetName); XLSX.writeFile(wb,'exams-'+currentTab+'.xlsx'); }

  function clearFilters() {
    if(searchInput) searchInput.value = '';
    if(extraFilter1) extraFilter1.value = '';
    if(extraFilter2) extraFilter2.value = '';
    if(window.statusFilter) window.statusFilter.value = '';
    if(window.courseFilter) window.courseFilter.value = '';
    if(window.groupFilter) window.groupFilter.value = '';
    if(window.instructorFilter) window.instructorFilter.value = '';
    if(window.graderFilter) window.graderFilter.value = '';
    if(window.gradingStatusFilter) window.gradingStatusFilter.value = '';
    if(window.plansInstructorFilter) window.plansInstructorFilter.value = '';
    if(window.sortSelect) window.sortSelect.value = 'date-asc';
    renderBody();
  }

  function exportPdf(){ 
    // Generate clean HTML table for PDF export
    const titleMap={plans:'Công tác khảo thí',schedule:'Lịch thi cả năm học',grading:'Chấm thi kết thúc HP'}; 
    const rows = filterAndSort();
    
    let tableHtml = '<table class="pdf-table"><thead><tr>';
    
    // Generate headers based on current tab
    let headers = [];
    if(currentTab==='plans') headers=['Kỳ thi','Mã HP','Tên học phần','Nhóm','Sĩ số','Hình thức','Trạng thái','Ngày thi','Giảng viên'];
    else if(currentTab==='schedule') headers=['Tên học phần','Mã môn','Lớp','Hình thức thi','SL sinh viên','GV ra đề','GV làm đáp án','Ngày thi','Loại thi'];
    else headers=['Học phần','Mã môn','Lớp','Cán bộ chấm thi','Trạng thái','Ngày trả bài','SL sinh viên'];
    
    headers.forEach(h => tableHtml += `<th>${h}</th>`);
    tableHtml += '</tr></thead><tbody>';
    
    // Generate rows
    rows.forEach(r => {
      tableHtml += '<tr>';
      if(currentTab==='plans') {
        tableHtml += `<td>${r.exam||''}</td><td>${r.courseCode||''}</td><td>${r.courseName||''}</td><td>${r.group||''}</td><td>${r.students||''}</td><td>${r.method||''}</td><td>${STATUS_META[r.status]?.label||r.status}</td><td>${fmtDate(r.date)}</td><td>${r.instructor||''}</td>`;
      } else if(currentTab==='schedule') {
        tableHtml += `<td>${r.courseName||''}</td><td>${r.courseCode||''}</td><td>${r.group||''}</td><td>${r.method||''}</td><td>${r.students||''}</td><td>${r.examMaker||''}</td><td>${r.answerMaker||''}</td><td>${fmtDate(r.date)}</td><td>${r.examType||''}</td>`;
      } else {
        const gradingStatus = GRADING_META[r.status]?.label || r.status;
        tableHtml += `<td>${r.courseName||''}</td><td>${r.courseCode||''}</td><td>${r.group||''}</td><td>${r.grader||''}</td><td>${gradingStatus}</td><td>${fmtDate(r.returnDate)}</td><td>${r.students||''}</td>`;
      }
      tableHtml += '</tr>';
    });
    tableHtml += '</tbody></table>';
    
    const printDate = new Date().toLocaleDateString('vi-VN');
    const win=window.open('','_blank','width=1000,height=700'); 
    if(!win){ alert('Popup bị chặn. Vui lòng cho phép popup để xuất PDF.'); return; }
    
    win.document.write(`
      <html>
        <head>
          <title>${titleMap[currentTab]} - ${printDate}</title>
          <meta charset="utf-8"/>
          <style>
            @page { margin: 15mm; size: A4; }
            * { box-sizing: border-box; }
            body { 
              font-family: 'Times New Roman', serif; 
              margin: 0; 
              padding: 20px; 
              font-size: 12px;
              line-height: 1.4;
              color: #000;
            }
            .header { 
              text-align: center; 
              margin-bottom: 20px; 
              border-bottom: 2px solid #000;
              padding-bottom: 10px;
            }
            .header h1 { 
              font-size: 18px; 
              margin: 0 0 5px 0; 
              font-weight: bold;
              text-transform: uppercase;
            }
            .header .date { 
              font-size: 11px; 
              font-style: italic;
            }
            .pdf-table { 
              width: 100%; 
              border-collapse: collapse; 
              margin: 10px 0;
              font-size: 10px;
            }
            .pdf-table th, .pdf-table td { 
              border: 1px solid #000; 
              padding: 4px 6px; 
              text-align: left; 
              vertical-align: top;
              word-wrap: break-word;
            }
            .pdf-table th { 
              background-color: #f0f0f0; 
              font-weight: bold;
              text-align: center;
            }
            .pdf-table tr:nth-child(even) {
              background-color: #f9f9f9;
            }
            .footer {
              margin-top: 20px;
              text-align: right;
              font-size: 10px;
              font-style: italic;
            }
            @media print {
              body { padding: 0; }
              .no-print { display: none !important; }
              .pdf-table { font-size: 9px; }
              .pdf-table th, .pdf-table td { padding: 3px 4px; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${titleMap[currentTab]}</h1>
            <div class="date">Ngày xuất: ${printDate}</div>
          </div>
          ${tableHtml}
          <div class="footer">
            Tổng số bản ghi: ${rows.length}
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    win.document.close(); 
  }

  function printTable(){ 
    exportPdf(); // Use the same optimized PDF export for printing
  }

  function importExcel(file){ if(!window.XLSX){ alert('Thiếu thư viện XLSX'); return; } const reader=new FileReader(); reader.onload=e=>{ try{ const dataArr=new Uint8Array(e.target.result); const wb=XLSX.read(dataArr,{type:'array'}); const ws=wb.Sheets[wb.SheetNames[0]]; const json=XLSX.utils.sheet_to_json(ws); if(currentTab==='plans'){ json.forEach((r,i)=> data.plans.push({ id:nextId(data.plans)+i, exam:r.Exam||r.exam||'', courseCode:r.CourseCode||'', courseName:r.CourseName||'', group:r.Group||'', students:parseInt(r.Students||0,10)||0, method:r.Method||'', status:STATUS_FLOW.includes(r.Status)?r.Status:'prepare', date:r.Date||'' })); persist('plans');         } else if(currentTab==='schedule'){ 
          json.forEach((r,i)=> data.schedule.push({ 
            id:nextId(data.schedule)+i, 
            courseName: r['Tên học phần'] || r.courseName || '',
            courseCode: r['Mã môn'] || r.courseCode || '', 
            group: r['Lớp'] || r.group || '', 
            method: r['Hình thức thi'] || r.method || '', 
            students: parseInt(r['SL sinh viên'] || r.students || 0, 10) || 0,
            examMaker: r['GV ra đề'] || r.examMaker || '',
            answerMaker: r['GV làm đáp án'] || r.answerMaker || '',
            date: r['Ngày thi'] || r.date || '', 
            examType: r['Loại thi'] || r.examType || 'Cuối kỳ',
            slot: r['Buổi'] || r.slot || 'Sáng',
            room: r['Phòng'] || r.room || '',
            note: r['Ghi chú'] || r.note || ''
          })); 
          persist('schedule'); 
        } renderBody(); }catch(err){ alert('Lỗi nhập Excel: '+err.message); } }; reader.readAsArrayBuffer(file); }

  function buildUI(target){
    target.innerHTML='';
    hostEl=target;
    // mark host and remove outer paddings so module can span full content width
    try{
      hostEl.classList.add('exams-full');
      hostEl.style.padding = '0';
      hostEl.style.margin = '0';
      hostEl.style.maxWidth = '100%';
      hostEl.style.boxSizing = 'border-box';
    }catch(e){}
    
    // Listen for sidebar toggle events to adjust table width
    const observeSidebarChanges = () => {
      const sidebar = document.querySelector('.sidebar, #sidebar, .side-menu');
      const mainContent = document.querySelector('.main-content, #main-content, .content-wrapper');
      
      if (sidebar && mainContent) {
        // Create a MutationObserver to watch for class changes on sidebar
        const observer = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
              // Delay to allow CSS transitions to complete
              setTimeout(() => {
                if (hostEl && hostEl.querySelector('.ex-table-wrapper')) {
                  const tableWrapper = hostEl.querySelector('.ex-table-wrapper');
                  const table = hostEl.querySelector('.ex-table');
                  if (tableWrapper && table) {
                    // Force recalculation of width
                    tableWrapper.style.width = '100%';
                    table.style.width = '100%';
                  }
                }
              }, 100);
            }
          });
        });
        
        observer.observe(sidebar, { attributes: true, attributeFilter: ['class'] });
        
        // Also observe body for any global layout changes
        const bodyObserver = new MutationObserver(() => {
          setTimeout(() => {
            if (hostEl && hostEl.querySelector('.ex-table')) {
              const table = hostEl.querySelector('.ex-table');
              if (table) {
                table.style.width = '100%';
              }
            }
          }, 150);
        });
        
        bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
    };
    
    const header=buildHeader();
    const container=createEl('div',{class:'ex-wrap'});
    // ensure internal wrapper uses full width
    container.style.width = '100%';
    container.style.maxWidth = '100%';
    const tabs=buildTabs();
    container.appendChild(tabs);
    hostEl.appendChild(header);
    hostEl.appendChild(container);
    buildToolbar();
    buildTable();
    renderBody();
    
    // Start observing sidebar changes after UI is built
    setTimeout(observeSidebarChanges, 200);
  }  function renderInto(target){ const el=typeof target==='string'? document.querySelector(target): target; if(!el) return false; buildUI(el); return true; }

  (function injectCSS(){ if(document.getElementById('exams-basic-css')) return; const css=`
/* Force full width for exams module */
.exams-full {
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  box-sizing: border-box !important;
  transition: width 0.3s ease;
}
.exams-full .ex-wrap,
.exams-full .ex-table-wrapper,
.exams-full .ex-table,
.exams-full .ex-toolbar,
.exams-full .ex-tabs,
.exams-full .ex-module-header {
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  transition: width 0.3s ease;
}

/* Responsive adjustments for sidebar collapse/expand */
body.sidebar-collapsed .exams-full,
body.menu-collapsed .exams-full,
body.sidebar-minimized .exams-full {
  width: 100% !important;
}

body.sidebar-collapsed .exams-full .ex-table,
body.menu-collapsed .exams-full .ex-table,
body.sidebar-minimized .exams-full .ex-table {
  width: 100% !important;
  min-width: 100% !important;
}

/* Handle various sidebar class variations */
.sidebar-collapsed ~ * .exams-full,
.menu-collapsed ~ * .exams-full,
.sidebar-minimized ~ * .exams-full {
  width: 100% !important;
}

/* Base Styles */
#content-area .ex-wrap{
  background:#fff;
  border:none;
  border-radius:0;
  padding:0;
  font-family:system-ui,Segoe UI,Roboto,Arial,sans-serif;
  max-width: none;
  width: 100%;
  margin: 0;
}

/* Modern Professional Header */
.exams-full .ex-module-header,
#content-area .ex-module-header {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 24px;
  padding: 24px 0;
  background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
  border: none;
  border-radius: 0;
  width: 100%;
  border-bottom: 1px solid #e2e8f0;
}

.exams-full .ex-header-row,
#content-area .ex-header-row { 
  display:flex; 
  align-items:center; 
  justify-content:space-between;
}

.exams-full .ex-title,
#content-area .ex-title { 
  margin:0; 
  font-size:1.75rem; 
  font-weight:700; 
  color:#1e293b; 
  display:flex; 
  align-items:center; 
  gap:12px;
  letter-spacing:-0.025em;
}

.exams-full .ex-title i,
#content-area .ex-title i{ 
  color:#3b82f6;
  font-size:1.5rem;
}

/* Add a subtitle for context */
.exams-full .ex-subtitle-text,
#content-area .ex-subtitle-text{
  font-size:0.95rem;
  color:#64748b;
  font-weight:400;
  margin-top:4px;
}

#content-area .ex-status-legend-row { display:flex; gap:12px; align-items:center; flex-wrap:wrap }
#content-area .ex-subtitle { font-size:0.9rem; font-weight:600; color:#334155; min-width:140px }
#content-area .ex-status-legend { background:transparent; padding:0; flex:1 }
#content-area .ex-legend-items { display:flex; gap:10px; flex-wrap:wrap; align-items:center }

/* Modern Professional Tabs */
.exams-full .ex-tabs,
#content-area .ex-tabs{
  display:flex;
  gap:12px;
  margin:0 0 20px;
  border-bottom:2px solid #f1f5f9;
  flex-wrap:wrap;
  padding: 0 0 8px 0;
}

.exams-full .ex-tab,
#content-area .ex-tab{
  background:transparent;
  border:none;
  padding:0;
  font-size:14px;
  font-weight:500;
  color:#64748b;
  cursor:pointer;
  border-radius:12px;
  transition:all 0.3s ease;
  position:relative;
  min-width:200px;
  text-align:left;
}

.exams-full .ex-tab:hover,
#content-area .ex-tab:hover{
  color:#334155;
  transform:translateY(-2px);
}

.exams-full .ex-tab.active,
#content-area .ex-tab.active{
  color:#1e40af;
  background:linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  box-shadow:0 4px 12px rgba(30,64,175,0.1);
}

.exams-full .ex-tab.active::after,
#content-area .ex-tab.active::after{
  content:'';
  position:absolute;
  bottom:-10px;
  left:50%;
  transform:translateX(-50%);
  width:60%;
  height:3px;
  background:linear-gradient(90deg, #3b82f6, #1e40af);
  border-radius:2px;
}

.exams-full .ex-tab-content,
#content-area .ex-tab-content{
  padding:16px 20px;
  display:flex;
  flex-direction:column;
  gap:8px;
}

.exams-full .ex-tab-header,
#content-area .ex-tab-header{
  display:flex;
  align-items:center;
  gap:12px;
  font-weight:600;
  font-size:15px;
}

.exams-full .ex-tab-header i,
#content-area .ex-tab-header i{
  font-size:18px;
  color:#3b82f6;
  min-width:20px;
}

.exams-full .ex-tab.active .ex-tab-header i,
#content-area .ex-tab.active .ex-tab-header i{
  color:#1e40af;
}

.exams-full .ex-tab-title,
#content-area .ex-tab-title{
  font-weight:600;
  letter-spacing:-0.025em;
}

.exams-full .ex-tab-description,
#content-area .ex-tab-description{
  font-size:12px;
  color:#64748b;
  font-weight:400;
  line-height:1.4;
  margin-left:32px;
}

.exams-full .ex-tab.active .ex-tab-description,
#content-area .ex-tab.active .ex-tab-description{
  color:#475569;
}

/* Modern Filter Bar Design */
.exams-full .ex-toolbar,
#content-area .ex-toolbar{ 
  margin: 0 0 24px 0; 
  background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
  border: 1px solid #e2e8f0;
  border-radius: 16px; 
  padding: 20px 24px; 
  display: flex; 
  gap: 16px; 
  align-items: flex-start; 
  flex-wrap: wrap;
  width: 100%;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
  position: relative;
  overflow: hidden;
}

.exams-full .ex-toolbar::before,
#content-area .ex-toolbar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #3b82f6, #1e40af, #7c3aed);
  border-radius: 16px 16px 0 0;
}

.exams-full .ex-filter-row,
#content-area .ex-filter-row{ 
  display: flex; 
  gap: 12px; 
  align-items: center; 
  padding: 16px 20px; 
  background: #ffffff;
  border-radius: 12px; 
  border: 1px solid #e2e8f0; 
  flex: 1 1 600px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  position: relative;
  min-height: 56px;
}

.exams-full .ex-filter-row::before,
#content-area .ex-filter-row::before {
  content: '';
  position: absolute;
  left: 20px;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 24px;
  background: linear-gradient(135deg, #3b82f6, #1e40af);
  border-radius: 2px;
}

.exams-full .ex-action-row,
#content-area .ex-action-row{ 
  display: flex; 
  gap: 10px; 
  align-items: center; 
  justify-content: flex-end; 
  margin-left: auto;
  padding: 8px 0;
}

/* Enhanced Input Styles */
.exams-full .ex-search,
.exams-full .ex-filter,
#content-area .ex-search,
#content-area .ex-filter{ 
  padding: 12px 16px; 
  border: 2px solid #e2e8f0; 
  border-radius: 12px; 
  font-size: 14px; 
  flex: 0 1 200px; 
  max-width: 280px; 
  background: #ffffff;
  font-weight: 500;
  transition: all 0.3s ease;
  color: #1e293b;
  position: relative;
}

.exams-full .ex-search,
#content-area .ex-search {
  padding-left: 44px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='%2364748b' viewBox='0 0 16 16'%3E%3Cpath d='M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: 16px center;
  background-size: 16px;
}

.exams-full .ex-search:focus,
.exams-full .ex-filter:focus,
#content-area .ex-search:focus,
#content-area .ex-filter:focus{ 
  outline: none; 
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1), 0 4px 12px rgba(59, 130, 246, 0.15); 
  border-color: #3b82f6;
  transform: translateY(-1px);
}

.exams-full .ex-search::placeholder,
#content-area .ex-search::placeholder {
  color: #9ca3af;
  font-weight: 400;
}

/* Enhanced Button Styles */
.exams-full .ex-btn,
#content-area .ex-btn{ 
  border: none; 
  padding: 12px 18px; 
  font-size: 14px; 
  border-radius: 12px; 
  display: flex; 
  align-items: center; 
  gap: 8px; 
  font-weight: 600; 
  cursor: pointer; 
  box-shadow: 0 2px 4px rgba(0,0,0,0.08);
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.exams-full .ex-btn::before,
#content-area .ex-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
  transition: left 0.5s ease;
}

.exams-full .ex-btn:hover::before,
#content-area .ex-btn:hover::before {
  left: 100%;
}

.exams-full .ex-btn:hover,
#content-area .ex-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.exams-full .ex-btn:active,
#content-area .ex-btn:active {
  transform: translateY(0);
}

.exams-full .ex-btn-primary,
#content-area .ex-btn-primary{ 
  background: linear-gradient(135deg, #3b82f6, #1e40af); 
  color: #fff;
}

.exams-full .ex-btn-success,
#content-area .ex-btn-success{ 
  background: linear-gradient(135deg, #10b981, #059669); 
  color: #fff;
}

.exams-full .ex-btn-danger,
#content-area .ex-btn-danger{ 
  background: linear-gradient(135deg, #ef4444, #dc2626); 
  color: #fff;
}

.exams-full .ex-btn-info,
#content-area .ex-btn-info{ 
  background: linear-gradient(135deg, #f59e0b, #d97706); 
  color: #fff;
}

.exams-full .ex-btn-secondary,
#content-area .ex-btn-secondary{ 
  background: linear-gradient(135deg, #6b7280, #4b5563); 
  color: #fff;
}

.exams-full .ex-btn-outline,
#content-area .ex-btn-outline{ 
  background: #ffffff; 
  border: 2px solid #e2e8f0; 
  color: #374151;
}

.exams-full .ex-btn-outline:hover,
#content-area .ex-btn-outline:hover {
  border-color: #3b82f6;
  color: #3b82f6;
}

/* Action dropdown styles */
.exams-full .ex-action-dropdown,
#content-area .ex-action-dropdown {
  position: relative;
  display: inline-block;
}

.exams-full .ex-action-trigger,
#content-area .ex-action-trigger {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 6px 10px;
  cursor: pointer;
  font-size: 16px;
  color: #64748b;
  transition: all 0.2s ease;
}

.exams-full .ex-action-trigger:hover,
#content-area .ex-action-trigger:hover {
  background: #e2e8f0;
  color: #334155;
}

.exams-full .ex-action-menu,
#content-area .ex-action-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  min-width: 120px;
  z-index: 1000;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-5px);
  transition: all 0.2s ease;
}

.exams-full .ex-action-dropdown.active .ex-action-menu,
#content-area .ex-action-dropdown.active .ex-action-menu {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.exams-full .ex-action-item,
#content-area .ex-action-item {
  width: 100%;
  padding: 10px 12px;
  border: none;
  background: none;
  text-align: left;
  cursor: pointer;
  font-size: 13px;
  color: #374151;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: background 0.2s ease;
}

.exams-full .ex-action-item:hover,
#content-area .ex-action-item:hover {
  background: #f8fafc;
}

.exams-full .ex-action-item.ex-action-delete:hover,
#content-area .ex-action-item.ex-action-delete:hover {
  background: #fef2f2;
  color: #dc2626;
}

.exams-full .ex-action-item:first-child,
#content-area .ex-action-item:first-child {
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
}

.exams-full .ex-action-item:last-child,
#content-area .ex-action-item:last-child {
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
}

/* Mini actions */
.exams-full .ex-mini-btn,
#content-area .ex-mini-btn{ 
  background: #ffffff; 
  border: 2px solid #e2e8f0; 
  padding: 8px 12px; 
  border-radius: 8px; 
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  color: #64748b;
  transition: all 0.2s ease;
}

.exams-full .ex-mini-btn:hover,
#content-area .ex-mini-btn:hover {
  border-color: #3b82f6;
  color: #3b82f6;
  transform: translateY(-1px);
}

/* Responsive Design */
@media (max-width: 1200px) {
  .exams-full .ex-filter-row,
  #content-area .ex-filter-row {
    flex: 1 1 100%;
    margin-bottom: 16px;
  }
  
  .exams-full .ex-action-row,
  #content-area .ex-action-row {
    margin-left: 0;
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .exams-full .ex-toolbar,
  #content-area .ex-toolbar {
    padding: 16px 20px;
    gap: 12px;
  }
  
  .exams-full .ex-filter-row,
  #content-area .ex-filter-row {
    padding: 12px 16px;
    flex-wrap: wrap;
    gap: 8px;
  }
  
  .exams-full .ex-search,
  .exams-full .ex-filter,
  #content-area .ex-search,
  #content-area .ex-filter {
    flex: 1 1 140px;
    min-width: 140px;
    max-width: none;
  }
  
  .exams-full .ex-btn,
  #content-area .ex-btn {
    padding: 10px 14px;
    font-size: 13px;
  }
  
  .exams-full .ex-action-row,
  #content-area .ex-action-row {
    flex-wrap: wrap;
    gap: 8px;
  }
}

@media (max-width: 480px) {
  .exams-full .ex-toolbar,
  #content-area .ex-toolbar {
    padding: 12px 16px;
  }
  
  .exams-full .ex-filter-row,
  #content-area .ex-filter-row {
    padding: 10px 12px;
  }
  
  .exams-full .ex-filter-row::before,
  #content-area .ex-filter-row::before {
    left: 12px;
  }
  
  .exams-full .ex-search,
  #content-area .ex-search {
    padding-left: 36px;
    background-position: 12px center;
  }
}

/* Badges: pill, stronger weight, subtle shadow */
#content-area .ex-status-badge{ padding:6px 12px; border-radius:999px; font-weight:700; font-size:12px; display:inline-block }
#content-area .ex-badge-success{ background:#10b981;color:#fff; box-shadow:0 6px 18px rgba(16,185,129,0.08) }
#content-area .ex-badge-primary{ background:#3b82f6;color:#fff; box-shadow:0 6px 18px rgba(59,130,246,0.08) }
#content-area .ex-badge-warning{ background:#f59e0b;color:#fff; box-shadow:0 6px 18px rgba(245,158,11,0.06) }
#content-area .ex-badge-info{ background:#f97316;color:#fff; box-shadow:0 6px 18px rgba(249,115,22,0.06) }
#content-area .ex-badge-danger{ background:#ef4444;color:#fff; box-shadow:0 6px 18px rgba(239,68,68,0.08) }

/* Modern Table Design */
.exams-full .ex-table-wrapper,
#content-area .ex-table-wrapper{ 
  overflow-x: auto; 
  margin-top: 0; 
  border-radius: 16px; 
  box-shadow: 0 4px 16px rgba(0,0,0,0.08); 
  border: 1px solid #e2e8f0; 
  width: 100%;
  padding: 0;
  background: #ffffff;
  position: relative;
}

.exams-full .ex-table-wrapper::before,
#content-area .ex-table-wrapper::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #3b82f6, #1e40af, #7c3aed);
  border-radius: 16px 16px 0 0;
}

.exams-full .ex-table,
#content-area .ex-table{ 
  width: 100%; 
  min-width: 700px; 
  border-collapse: separate;
  border-spacing: 0;
  font-size: 14px;
  table-layout: auto;
  background: #ffffff;
  border-radius: 16px;
  overflow: hidden;
}

/* Modern Table Headers */
.exams-full .ex-table th,
#content-area .ex-table th{ 
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%); 
  text-align: left; 
  padding: 18px 16px; 
  font-weight: 700; 
  color: #1e293b; 
  border-bottom: 2px solid #e2e8f0; 
  position: sticky; 
  top: 0; 
  z-index: 12;
  font-size: 13px;
  letter-spacing: 0.025em;
  text-transform: uppercase;
  border-right: 1px solid #f1f5f9;
}

.exams-full .ex-table th:first-child,
#content-area .ex-table th:first-child {
  border-top-left-radius: 12px;
  padding-left: 20px;
}

.exams-full .ex-table th:last-child,
#content-area .ex-table th:last-child {
  border-top-right-radius: 12px;
  border-right: none;
  padding-right: 20px;
}

/* Modern Table Rows */
.exams-full .ex-table td,
#content-area .ex-table td{ 
  padding: 16px; 
  border-bottom: 1px solid #f1f5f9; 
  color: #374151;
  vertical-align: middle;
  border-right: 1px solid #f8fafc;
  transition: all 0.2s ease;
}

.exams-full .ex-table td:first-child,
#content-area .ex-table td:first-child {
  padding-left: 20px;
  font-weight: 600;
  color: #1e293b;
}

.exams-full .ex-table td:last-child,
#content-area .ex-table td:last-child {
  border-right: none;
  padding-right: 20px;
  white-space: nowrap;
}

/* Enhanced Row Hover Effects */
.exams-full .ex-table tr:hover,
#content-area .ex-table tr:hover { 
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  transform: scale(1.001);
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

.exams-full .ex-table tr:hover td,
#content-area .ex-table tr:hover td {
  border-color: #e2e8f0;
}

/* Zebra Striping with Modern Colors */
.exams-full .ex-table tr:nth-child(even),
#content-area .ex-table tr:nth-child(even){ 
  background: linear-gradient(135deg, #ffffff 0%, #fafbfc 100%);
}

.exams-full .ex-table tr:nth-child(odd),
#content-area .ex-table tr:nth-child(odd){ 
  background: #ffffff;
}

/* Enhanced Status Badges */
.exams-full .ex-status-badge,
#content-area .ex-status-badge{ 
  padding: 8px 14px; 
  border-radius: 20px; 
  font-weight: 600; 
  font-size: 12px; 
  display: inline-flex;
  align-items: center;
  gap: 6px;
  text-transform: uppercase;
  letter-spacing: 0.025em;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.exams-full .ex-badge-success,
#content-area .ex-badge-success{ 
  background: linear-gradient(135deg, #10b981, #059669);
  color: #ffffff; 
  box-shadow: 0 4px 12px rgba(16,185,129,0.3);
}

.exams-full .ex-badge-primary,
#content-area .ex-badge-primary{ 
  background: linear-gradient(135deg, #3b82f6, #1e40af);
  color: #ffffff; 
  box-shadow: 0 4px 12px rgba(59,130,246,0.3);
}

.exams-full .ex-badge-warning,
#content-area .ex-badge-warning{ 
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #ffffff; 
  box-shadow: 0 4px 12px rgba(245,158,11,0.3);
}

.exams-full .ex-badge-info,
#content-area .ex-badge-info{ 
  background: linear-gradient(135deg, #f97316, #ea580c);
  color: #ffffff; 
  box-shadow: 0 4px 12px rgba(249,115,22,0.3);
}

.exams-full .ex-badge-danger,
#content-area .ex-badge-danger{ 
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: #ffffff; 
  box-shadow: 0 4px 12px rgba(239,68,68,0.3);
}
/* Dynamic Column Widths - Optimized for Modern Layout */
.exams-full .ex-table th,
.exams-full .ex-table td,
#content-area .ex-table th,
#content-area .ex-table td{
  width: auto;
  min-width: 100px;
}

/* Specific column adjustments for better readability */
.exams-full .ex-table th:nth-child(1),
.exams-full .ex-table td:nth-child(1),
#content-area .ex-table th:nth-child(1),
#content-area .ex-table td:nth-child(1){ min-width: 180px; } /* Tên học phần */

.exams-full .ex-table th:nth-child(2),
.exams-full .ex-table td:nth-child(2),
#content-area .ex-table th:nth-child(2),
#content-area .ex-table td:nth-child(2){ min-width: 90px; } /* Mã môn */

.exams-full .ex-table th:nth-child(3),
.exams-full .ex-table td:nth-child(3),
#content-area .ex-table th:nth-child(3),
#content-area .ex-table td:nth-child(3){ min-width: 80px; } /* Lớp */

.exams-full .ex-table th:nth-child(4),
.exams-full .ex-table td:nth-child(4),
#content-area .ex-table th:nth-child(4),
#content-area .ex-table td:nth-child(4){ min-width: 120px; } /* Hình thức thi */

.exams-full .ex-table th:nth-child(5),
.exams-full .ex-table td:nth-child(5),
#content-area .ex-table th:nth-child(5),
#content-area .ex-table td:nth-child(5){ min-width: 100px; } /* SL sinh viên */

.exams-full .ex-table th:nth-child(6),
.exams-full .ex-table td:nth-child(6),
#content-area .ex-table th:nth-child(6),
#content-area .ex-table td:nth-child(6){ min-width: 140px; } /* GV ra đề */

.exams-full .ex-table th:nth-child(7),
.exams-full .ex-table td:nth-child(7),
#content-area .ex-table th:nth-child(7),
#content-area .ex-table td:nth-child(7){ min-width: 140px; } /* GV làm đáp án */

.exams-full .ex-table th:nth-child(8),
.exams-full .ex-table td:nth-child(8),
#content-area .ex-table th:nth-child(8),
#content-area .ex-table td:nth-child(8){ min-width: 110px; } /* Ngày thi */

.exams-full .ex-table th:nth-child(9),
.exams-full .ex-table td:nth-child(9),
#content-area .ex-table th:nth-child(9),
#content-area .ex-table td:nth-child(9){ min-width: 100px; } /* Loại thi */

.exams-full .ex-table th:last-child,
.exams-full .ex-table td:last-child,
#content-area .ex-table th:last-child,
#content-area .ex-table td:last-child{ 
  min-width: 120px;
  text-align: center;
}

/* Text overflow handling for long content */
.exams-full .ex-table td,
#content-area .ex-table td{ 
  overflow: hidden; 
  text-overflow: ellipsis; 
  white-space: nowrap;
}

/* Allow wrapping for specific columns that benefit from it */
.exams-full .ex-table td:nth-child(1),
.exams-full .ex-table td:nth-child(6),
.exams-full .ex-table td:nth-child(7),
#content-area .ex-table td:nth-child(1),
#content-area .ex-table td:nth-child(6),
#content-area .ex-table td:nth-child(7) {
  white-space: normal;
  line-height: 1.4;
  max-width: 200px;
}

/* Modern Responsive Design */
@media (max-width: 1200px) { 
  .exams-full .ex-wrap,
  #content-area .ex-wrap{ 
    padding: 16px;
  } 
  
  .exams-full .ex-filter-row,
  #content-area .ex-filter-row{ 
    flex-direction: row; 
    flex-wrap: wrap;
    gap: 10px;
  }
  
  .exams-full .ex-table,
  #content-area .ex-table {
    min-width: 800px;
  }
}

@media (max-width: 900px) { 
  .exams-full .ex-filter-row,
  #content-area .ex-filter-row{ 
    flex-direction: column; 
    align-items: stretch;
  } 
  
  .exams-full .ex-action-row,
  #content-area .ex-action-row{ 
    margin-left: 0; 
    justify-content: flex-start;
    flex-wrap: wrap;
  } 
  
  .exams-full .ex-table,
  #content-area .ex-table{ 
    min-width: 700px;
    font-size: 13px;
  }
  
  .exams-full .ex-table th,
  .exams-full .ex-table td,
  #content-area .ex-table th,
  #content-area .ex-table td {
    padding: 12px 8px;
  }
}

@media (max-width: 600px) { 
  .exams-full .ex-table,
  #content-area .ex-table{ 
    min-width: 600px; 
    font-size: 12px;
  }
  
  .exams-full .ex-table th,
  .exams-full .ex-table td,
  #content-area .ex-table th,
  #content-area .ex-table td {
    padding: 10px 6px;
  }
  
  .exams-full .ex-btn span,
  #content-area .ex-btn span{ 
    display: none;
  }
  
  .exams-full .ex-status-badge,
  #content-area .ex-status-badge {
    font-size: 10px;
    padding: 6px 10px;
  }
}

/* Loading Animation for Table */
.exams-full .ex-table-loading,
#content-area .ex-table-loading {
  position: relative;
  opacity: 0.7;
}

.exams-full .ex-table-loading::after,
#content-area .ex-table-loading::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent);
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

/* Empty State Styling */
.exams-full .ex-table-empty,
#content-area .ex-table-empty {
  text-align: center;
  padding: 60px 20px;
  color: #64748b;
  font-size: 16px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-radius: 12px;
  margin: 20px 0;
}

.exams-full .ex-table-empty i,
#content-area .ex-table-empty i {
  font-size: 48px;
  color: #cbd5e1;
  margin-bottom: 16px;
  display: block;
}

/* Enhanced Action Column */
.exams-full .ex-table td:last-child,
#content-area .ex-table td:last-child {
  text-align: center;
  padding: 12px 16px;
}

/* Print Optimizations */
@media print { 
  .exams-full .ex-toolbar, 
  .exams-full .ex-tabs, 
  .exams-full .ex-module-header,
  #content-area .ex-toolbar, 
  #content-area .ex-tabs, 
  #content-area .ex-module-header { 
    display: none;
  } 
  
  .exams-full .ex-table,
  #content-area .ex-table{ 
    font-size: 10px;
    box-shadow: none;
    border: 1px solid #000;
  }
  
  .exams-full .ex-table th,
  .exams-full .ex-table td,
  #content-area .ex-table th,
  #content-area .ex-table td {
    border: 1px solid #000;
    padding: 4px;
  }
  
  .exams-full .ex-table-wrapper,
  #content-area .ex-table-wrapper {
    box-shadow: none;
    border-radius: 0;
  }
}
`; const style=document.createElement('style'); style.id='exams-basic-css'; style.textContent=css; document.head.appendChild(style); })();

  window.ExamsModule = { renderInto, VERSION, __VANILLA__: true };
})();
