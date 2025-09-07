# Hệ thống Quản lý Công việc - Khoa An ninh điều tra

## 📋 Tổng quan

Hệ thống quản lý công việc offline được xây dựng bằng HTML, CSS, JavaScript thuần và Local Storage, với backend PHP và MySQL.

## 🚀 Khởi chạy hệ thống

### 1. Khởi động PHP Server
```bash
php -S localhost:8080
```

### 2. Khởi tạo Database
Truy cập: http://localhost:8080/project/init_database.php

### 3. Test hệ thống
- **API Test Page**: http://localhost:8080/project/api_test_page.php
- **Demo Database**: http://localhost:8080/project/demo_database_integration.html
- **Simple Test**: http://localhost:8080/project/simple_test.php

## 📊 Modules và API Endpoints

### 1. Documents (Văn bản)
- `GET /project/modules/documents/get.php` - Lấy danh sách văn bản
- `POST /project/modules/documents/add.php` - Thêm văn bản mới
- `PUT /project/modules/documents/update.php` - Cập nhật văn bản
- `DELETE /project/modules/documents/delete.php` - Xóa văn bản

### 2. Staff (Cán bộ)
- `GET /project/modules/staff/get.php` - Lấy danh sách cán bộ
- `POST /project/modules/staff/add.php` - Thêm cán bộ mới
- `PUT /project/modules/staff/update.php` - Cập nhật cán bộ
- `DELETE /project/modules/staff/delete.php` - Xóa cán bộ

### 3. Assets (Tài sản)
- `GET /project/modules/assets/get.php` - Lấy danh sách tài sản
- `POST /project/modules/assets/add.php` - Thêm tài sản mới
- `PUT /project/modules/assets/update.php` - Cập nhật tài sản
- `DELETE /project/modules/assets/delete.php` - Xóa tài sản

### 4. Exams (Kỳ thi)
- `GET /project/modules/exams/get.php` - Lấy danh sách kỳ thi
- `POST /project/modules/exams/add.php` - Thêm kỳ thi mới
- `PUT /project/modules/exams/update.php` - Cập nhật kỳ thi
- `DELETE /project/modules/exams/delete.php` - Xóa kỳ thi

### 5. Handbook (Sổ tay)
- `GET /project/modules/handbook/get.php` - Lấy danh sách sổ tay
- `POST /project/modules/handbook/add.php` - Thêm sổ tay mới
- `PUT /project/modules/handbook/update.php` - Cập nhật sổ tay
- `DELETE /project/modules/handbook/delete.php` - Xóa sổ tay

### 6. Research (Nghiên cứu)
- `GET /project/modules/research/get.php` - Lấy danh sách nghiên cứu
- `POST /project/modules/research/add.php` - Thêm nghiên cứu mới
- `PUT /project/modules/research/update.php` - Cập nhật nghiên cứu
- `DELETE /project/modules/research/delete.php` - Xóa nghiên cứu

### 7. Projects (Dự án)
- `GET /project/modules/projects/get.php` - Lấy danh sách dự án
- `POST /project/modules/projects/add.php` - Thêm dự án mới
- `PUT /project/modules/projects/update.php` - Cập nhật dự án
- `DELETE /project/modules/projects/delete.php` - Xóa dự án

### 8. Schedule (Lịch trình)
- `GET /project/modules/schedule/get.php` - Lấy danh sách lịch trình
- `POST /project/modules/schedule/add.php` - Thêm lịch trình mới
- `PUT /project/modules/schedule/update.php` - Cập nhật lịch trình
- `DELETE /project/modules/schedule/delete.php` - Xóa lịch trình

### 9. Reminders (Nhắc nhở)
- `GET /project/modules/reminders/get.php` - Lấy danh sách nhắc nhở
- `POST /project/modules/reminders/add.php` - Thêm nhắc nhở mới
- `PUT /project/modules/reminders/update.php` - Cập nhật nhắc nhở
- `DELETE /project/modules/reminders/delete.php` - Xóa nhắc nhở

### 10. Legal Documents (Văn bản pháp lý)
- `GET /project/modules/legal_documents/get.php` - Lấy danh sách văn bản pháp lý
- `POST /project/modules/legal_documents/add.php` - Thêm văn bản pháp lý mới
- `PUT /project/modules/legal_documents/update.php` - Cập nhật văn bản pháp lý
- `DELETE /project/modules/legal_documents/delete.php` - Xóa văn bản pháp lý

## 🗄️ Cấu trúc Database

### Bảng chính:
- `documents` - Văn bản đến/đi
- `staff` - Thông tin cán bộ
- `assets` - Quản lý tài sản
- `exams` - Kỳ thi và đào tạo
- `handbook` - Sổ tay hướng dẫn
- `research` - Nghiên cứu khoa học
- `projects` - Dự án nghiên cứu
- `schedule` - Lịch công tác
- `reminders` - Nhắc nhở và công việc
- `legal_documents` - Văn bản pháp lý
- `users` - Thông tin người dùng
- `categories` - Danh mục phân loại

## 🧪 Testing

### Test API Endpoints
1. Mở: http://localhost:8080/project/api_test_page.php
2. Click "Test All APIs" để test tất cả endpoints
3. Hoặc test từng module riêng biệt

### Test Database
1. Mở: http://localhost:8080/project/database_info.php
2. Xem thông tin chi tiết về database và các bảng

### Test Demo
1. Mở: http://localhost:8080/project/demo_database_integration.html
2. Test các chức năng CRUD của từng module

## 📁 Cấu trúc thư mục

```
project/
├── config.php                 # Cấu hình database
├── init_database.php          # Khởi tạo database
├── api_test_page.php          # Trang test API
├── database_info.php          # Thông tin database
├── demo_database_integration.html  # Demo đầy đủ
├── simple_test.php            # Test đơn giản
├── test_apis.php              # Test API JSON
├── quick_test.php             # Test nhanh
├── modules/                   # API modules
│   ├── documents/
│   ├── staff/
│   ├── assets/
│   ├── exams/
│   ├── handbook/
│   ├── research/
│   ├── projects/
│   ├── schedule/
│   ├── reminders/
│   └── legal_documents/
└── db_functions.php           # Helper functions
```

## 🔧 Cấu hình

### config.php
```php
<?php
$servername = "localhost";
$username = "root";
$password = "";
$dbname = "quan_ly_cong_viec";
?>
```

### Khởi tạo Database
Chạy file `init_database.php` để tạo tất cả các bảng và dữ liệu mẫu.

## 📝 Ghi chú

- Hệ thống sử dụng prepared statements để bảo mật
- Tất cả API endpoints đều có CORS support
- Database sử dụng UTF-8 encoding
- Frontend sử dụng vanilla JavaScript, không framework
- Hệ thống hoạt động hoàn toàn offline sau khi khởi tạo

## 🆘 Troubleshooting

### Lỗi kết nối Database
1. Kiểm tra MySQL/MariaDB đang chạy
2. Kiểm tra thông tin đăng nhập trong `config.php`
3. Đảm bảo database `quan_ly_cong_viec` đã được tạo

### API không hoạt động
1. Kiểm tra PHP server đang chạy trên port 8080
2. Kiểm tra đường dẫn file chính xác
3. Xem log lỗi trong console browser

### Tables không hiển thị trong phpMyAdmin
1. Chạy lại `init_database.php`
2. Kiểm tra quyền truy cập database
3. Xác nhận database name chính xác
