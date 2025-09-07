# Hệ thống Quản lý Công việc - Database API Integration

## Tổng quan

Dự án đã được cập nhật để tích hợp đầy đủ với cơ sở dữ liệu MySQL. Tất cả các module hiện tại sử dụng API RESTful để tương tác với database thay vì localStorage.

## Cấu trúc API

### Modules và Endpoints

Mỗi module có 4 endpoints API chuẩn:

```
project/modules/{module_name}/
├── get.php     # Lấy danh sách records (GET)
├── add.php     # Thêm record mới (POST)
├── update.php  # Cập nhật record (PUT)
└── delete.php  # Xóa record (DELETE)
```

### Danh sách Modules

1. **documents** - Quản lý văn bản
2. **staff** - Quản lý cán bộ
3. **assets** - Quản lý tài sản
4. **exams** - Quản lý kỳ thi
5. **handbook** - Sổ tay hướng dẫn
6. **research** - Quản lý nghiên cứu
7. **projects** - Quản lý dự án
8. **schedule** - Quản lý lịch trình
9. **reminders** - Quản lý nhắc nhở
10. **legal_documents** - Văn bản pháp lý

## Cách sử dụng API

### 1. Lấy danh sách records

```javascript
// GET /project/modules/documents/get.php?limit=100&direction=incoming
fetch('/project/modules/documents/get.php?limit=100&direction=incoming')
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            console.log('Documents:', data.data);
            console.log('Total:', data.total);
        }
    });
```

### 2. Thêm record mới

```javascript
// POST /project/modules/documents/add.php
const newDocument = {
    document_number: '123/2025',
    title: 'Văn bản mẫu',
    direction: 'incoming',
    document_date: '2025-08-31',
    received_date: '2025-08-31'
};

fetch('/project/modules/documents/add.php', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify(newDocument)
})
.then(response => response.json())
.then(data => {
    if (data.success) {
        console.log('Document created with ID:', data.id);
    }
});
```

### 3. Cập nhật record

```javascript
// PUT /project/modules/documents/update.php
const updateData = {
    id: 1,
    title: 'Văn bản đã cập nhật',
    status: 'approved'
};

fetch('/project/modules/documents/update.php', {
    method: 'PUT',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify(updateData)
})
.then(response => response.json())
.then(data => {
    if (data.success) {
        console.log('Document updated successfully');
    }
});
```

### 4. Xóa record

```javascript
// DELETE /project/modules/documents/delete.php?id=1
fetch('/project/modules/documents/delete.php?id=1', {
    method: 'DELETE'
})
.then(response => response.json())
.then(data => {
    if (data.success) {
        console.log('Document deleted successfully');
    }
});
```

## Cấu trúc Database

Database `quan_ly_cong_viec` chứa các bảng chính:

- `users` - Thông tin người dùng
- `documents` - Văn bản
- `staff` - Cán bộ
- `assets` - Tài sản
- `exams` - Kỳ thi
- `handbook` - Sổ tay
- `research_projects` - Dự án nghiên cứu
- `projects` - Dự án
- `schedules` - Lịch trình
- `reminders` - Nhắc nhở
- `legal_documents` - Văn bản pháp lý

## Testing

### Kiểm tra kết nối Database

Truy cập: `http://localhost:8080/project/db_connect.php`

### Test tất cả APIs

Truy cập: `http://localhost:8080/project/test_apis.php`

File này sẽ kiểm tra:
- Kết nối database
- Tồn tại của các bảng
- Tồn tại của các file API
- Số lượng records trong mỗi bảng

## Frontend Integration

### Documents Module

File `assets/js/documents.js` đã được cập nhật để:
- Sử dụng API database thay vì localStorage
- Hiển thị dữ liệu real-time từ database
- Hỗ trợ CRUD operations đầy đủ

### Các Module khác

Tương tự, các file JavaScript khác cũng đã được cập nhật:
- `staff.js` - Sử dụng `/project/modules/staff/`
- `research.js` - Sử dụng `/project/modules/research/` và `/project/modules/projects/`
- `schedules.js` - Sử dụng `/project/modules/schedule/`

## Lưu ý quan trọng

1. **CORS**: Tất cả API đều có header `Access-Control-Allow-Origin: *` để hỗ trợ cross-origin requests.

2. **Error Handling**: Mỗi API trả về JSON với format:
   ```json
   {
     "success": true|false,
     "data": [...], // cho GET
     "id": 123,     // cho POST
     "message": "...",
     "error": "..." // khi có lỗi
   }
   ```

3. **Validation**: Server-side validation được thực hiện cho tất cả inputs.

4. **Security**: 
   - Prepared statements để tránh SQL injection
   - Input sanitization
   - Error messages không expose sensitive information

## Troubleshooting

### Lỗi kết nối Database
- Kiểm tra file `config.php` có đúng thông tin database không
- Đảm bảo MySQL server đang chạy
- Kiểm tra user có quyền truy cập database không

### API không phản hồi
- Kiểm tra file path có đúng không
- Kiểm tra PHP có lỗi syntax không (check PHP error logs)
- Đảm bảo web server có quyền đọc file

### Frontend không load dữ liệu
- Mở Developer Tools (F12) kiểm tra Network tab
- Kiểm tra console có lỗi JavaScript không
- Đảm bảo API URLs đúng

## Phát triển thêm

Để thêm module mới:

1. Tạo bảng trong database
2. Tạo folder `modules/{module_name}/`
3. Tạo 4 file API (get.php, add.php, update.php, delete.php)
4. Cập nhật file JavaScript tương ứng
5. Thêm vào `test_apis.php` để monitoring

## Support

Nếu gặp vấn đề, kiểm tra:
1. PHP error logs
2. Browser Developer Tools
3. Database connection
4. File permissions
