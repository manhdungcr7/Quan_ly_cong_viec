# Lịch Tổng - Combined Calendar Component

Thành phần React FullCalendar tích hợp cho tab "Lịch tổng" trong ứng dụng Quản lý công việc.

## Tính năng chính

### 📅 **Hiển thị tích hợp**
- Gom tất cả sự kiện từ "Lịch giảng" và "Lịch công tác khác"
- Phân màu theo loại: Xanh dương (giảng dạy), Xanh lá (công tác)
- Legend hiển thị rõ ràng phân biệt loại sự kiện

### 🎯 **Giao diện chuyên nghiệp**
- Sử dụng FullCalendar v6 với React wrapper
- 3 chế độ xem: Tháng, Tuần, Ngày
- Thiết kế responsive, tương thích mọi thiết bị
- Hover effects và transitions mượt mà

### 💡 **Popup chi tiết**
- Click vào sự kiện để xem thông tin đầy đủ
- Hiển thị khác nhau theo loại:
  - **Lịch giảng**: Môn học, lớp, giảng viên, phòng, số tiết
  - **Lịch công tác**: Loại, địa điểm, chủ trì, thành phần

### ⏰ **Xử lý thời gian thông minh**
- Parse multiple date formats (DD/MM/YYYY, DD-MM-YYYY, "Thứ X DD/MM")
- Tự động tính thời gian kết thúc:
  - Từ chuỗi "08:00-10:00" 
  - Từ số tiết (mỗi tiết = 45 phút)
  - Mặc định +2 giờ nếu không xác định

## Cấu trúc dữ liệu

### Đầu vào (props)
```javascript
{
  events: [
    {
      id: "t1",
      type: "teaching",  // "teaching" | "work"
      title: "Luật hình sự - D30A",
      start: "2025-08-21T08:00:00",
      end: "2025-08-21T11:00:00",
      extendedProps: {
        subject: "Luật hình sự",
        class: "D30A",
        lecturer: "Thái",
        location: "B30",
        periods: 4
      }
    }
  ]
}
```

### Dữ liệu nguồn (localStorage)
- `teachingSchedules`: Lịch giảng từ tab 1
- `workSchedules`: Lịch công tác từ tab 2

## Build và triển khai

### Prerequisites
```bash
npm install
```

### Development
```bash
npm run dev    # Vite dev server
```

### Production Build
```bash
npm run build  # Tạo dist/combined-calendar.js + dist/style.css
```

### Tích hợp
1. File CSS được link trong `pages/dashboard.html`
2. File JS được load động khi vào tab "Lịch tổng"
3. Component mount vào `#combinedCalendarRoot`

## File cấu trúc

```
├── package.json              # Dependencies & scripts
├── vite.config.js            # Build config (IIFE format)
├── src/
│   └── combined-calendar.jsx # React component chính
├── dist/                     # Build output
│   ├── combined-calendar.js  # Bundle JS
│   └── style.css            # CSS styles
├── assets/
│   └── css/
│       └── fullcalendar.css # Fallback CSS
└── assets/js/
    └── schedules.js         # Integration logic
```

## Customization

### Thêm loại sự kiện mới
1. Thêm case trong `calculateEndTime()`
2. Thêm styling trong `enhancedStyles`
3. Thêm logic popup trong `handleEventClick()`

### Thay đổi giao diện
- Chỉnh `enhancedStyles` trong `combined-calendar.jsx`
- Hoặc override CSS trong `assets/css/fullcalendar.css`

### Mở rộng chức năng
- Thêm props mới vào `CombinedCalendar`
- Cập nhật `window.mountCombinedCalendar` helper
- Rebuild với `npm run build`

## Hỗ trợ

Nếu gặp vấn đề:
1. Kiểm tra console browser để debug
2. Đảm bảo React/ReactDOM đã load
3. Verify bundle paths trong network tab
4. Check localStorage data format

---
*Tạo bởi GitHub Copilot - Phiên bản Lịch tổng chuyên nghiệp*
