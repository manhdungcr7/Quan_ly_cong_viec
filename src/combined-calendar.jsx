import React, { useRef, useMemo } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
// FullCalendar styles
// NOTE: Package CSS not found in current distribution build path; using local handcrafted stylesheet instead.
import '../assets/css/fullcalendar.css';

// Enhanced styling with Vietnamese localization
const enhancedStyles = `
.fc { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
.fc .teaching-event { 
  background: linear-gradient(135deg,#2563eb,#3b82f6); 
  border: none; 
  color:#fff; 
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(37,99,235,0.3);
}
.fc .work-event { 
  background: linear-gradient(135deg,#059669,#10b981); 
  border: none; 
  color:#fff;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(5,150,105,0.3);
}
.fc .fc-daygrid-event { 
  padding:3px 6px; 
  font-size:12px; 
  border-radius:8px; 
  margin: 2px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.fc .fc-daygrid-event:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.15);
}
.fc .fc-timegrid-event { 
  border-radius:8px; 
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}
.fc .fc-timegrid-event:hover {
  filter: brightness(1.1);
}
.fc .fc-toolbar-title { font-weight:700; font-size:1.2rem; color:#1e293b; }
.fc .fc-button { 
  border-radius:8px !important; 
  font-weight:600; 
  padding: 6px 12px;
  transition: all 0.2s ease;
}
.fc .fc-button:hover {
  transform: translateY(-1px);
}
.fc .fc-today-button { 
  background: linear-gradient(135deg, #f59e0b, #f97316) !important;
  border-color: #f59e0b !important;
}
.fc .fc-dayGridMonth-button.fc-button-active,
.fc .fc-timeGridWeek-button.fc-button-active,
.fc .fc-timeGridDay-button.fc-button-active {
  background: linear-gradient(135deg, #2563eb, #3b82f6) !important;
  border-color: #1d4ed8 !important;
}
.combined-calendar-wrapper {
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.04);
  border: 1px solid #e2e8f0;
}
.calendar-legend {
  display: flex;
  gap: 20px;
  margin-bottom: 12px;
  padding: 8px 0;
  font-size: 13px;
  font-weight: 500;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 4px;
}
.legend-teaching { background: linear-gradient(135deg,#2563eb,#3b82f6); }
.legend-work { background: linear-gradient(135deg,#059669,#10b981); }
`;

if (typeof document !== 'undefined' && !document.getElementById('combinedCalendarInlineStyles')) {
  const styleTag = document.createElement('style');
  styleTag.id = 'combinedCalendarInlineStyles';
  styleTag.textContent = enhancedStyles;
  document.head.appendChild(styleTag);
}

export function CombinedCalendar({ events = [], initialView = 'timeGridWeek', onEventClick }) {
  const calendarRef = useRef(null);

  const mapped = useMemo(() => events.map(ev => ({
    ...ev,
    classNames: [(ev.type === 'teaching' ? 'teaching-event' : 'work-event')]
  })), [events]);

  const handleEventClick = (info) => {
    const event = info.event;
    const props = event.extendedProps;
    
    // Create detailed popup content based on event type
    let content = `<div style="font-family: system-ui; max-width: 300px;">`;
    content += `<h3 style="margin: 0 0 8px 0; color: #1e293b; font-size: 16px;">${event.title}</h3>`;
    content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Thời gian:</strong> ${event.start.toLocaleString('vi-VN')}</p>`;
    
    if (event.type === 'teaching') {
      if (props.subject) content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Môn học:</strong> ${props.subject}</p>`;
      if (props.class) content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Lớp:</strong> ${props.class}</p>`;
      if (props.lecturer) content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Giảng viên:</strong> ${props.lecturer}</p>`;
      if (props.location) content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Phòng:</strong> ${props.location}</p>`;
      if (props.periods) content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Số tiết:</strong> ${props.periods}</p>`;
    } else if (event.type === 'work') {
      if (props.workType) content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Loại:</strong> ${props.workType}</p>`;
      if (props.location) content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Địa điểm:</strong> ${props.location}</p>`;
      if (props.chair) content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Chủ trì:</strong> ${props.chair}</p>`;
      if (props.participants) content += `<p style="margin: 4px 0; color: #64748b; font-size: 14px;"><strong>Thành phần:</strong> ${props.participants}</p>`;
    }
    
    content += `</div>`;
    
    // Show popup tooltip (simple implementation)
    const popup = document.createElement('div');
    popup.innerHTML = content;
    popup.style.cssText = `
      position: fixed; 
      background: white; 
      border: 1px solid #e2e8f0; 
      border-radius: 12px; 
      padding: 16px; 
      box-shadow: 0 8px 32px rgba(0,0,0,0.15); 
      z-index: 10000;
      max-width: 320px;
      left: ${info.jsEvent.clientX + 10}px;
      top: ${info.jsEvent.clientY + 10}px;
    `;
    document.body.appendChild(popup);
    
    // Remove on click outside
    const removePopup = () => {
      if (popup.parentNode) popup.parentNode.removeChild(popup);
      document.removeEventListener('click', removePopup);
    };
    setTimeout(() => document.addEventListener('click', removePopup), 100);
    
    if (onEventClick) onEventClick(info.event);
  };

  return (
    <div className="combined-calendar-wrapper">
      {/* Legend */}
      <div className="calendar-legend">
        <div className="legend-item">
          <div className="legend-color legend-teaching"></div>
          <span>Lịch giảng</span>
        </div>
        <div className="legend-item">
          <div className="legend-color legend-work"></div>
          <span>Lịch công tác</span>
        </div>
      </div>
      
      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }}
        initialView={initialView}
        events={mapped}
        height="auto"
        slotMinTime="06:00:00"
        slotMaxTime="20:00:00"
        eventClick={handleEventClick}
        nowIndicator
        selectable={false}
        dayMaxEvents={3}
        firstDay={1}
        locale="vi"
        buttonText={{ 
          today: 'Hôm nay', 
          month: 'Tháng', 
          week: 'Tuần', 
          day: 'Ngày',
          prev: 'Trước',
          next: 'Sau'
        }}
        allDaySlot={false}
        slotLabelFormat={{
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        }}
      />
    </div>
  );
}

// Expose mount helper to global for legacy integration
window.mountCombinedCalendar = function mountCombinedCalendar(el, events) {
  const root = ReactDOM.createRoot(el);
  root.render(<CombinedCalendar events={events} />);
  return root;
};
