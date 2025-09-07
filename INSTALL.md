# Hướng dẫn Cài đặt và Sử dụng

## Cài đặt

### Yêu cầu hệ thống
- Trình duyệt web hiện đại (Chrome, Firefox, Safari, Edge)
- Không cần kết nối internet sau lần đầu tải

### Cách 1: Chạy trực tiếp
1. Tải về toàn bộ thư mục dự án
2. Mở file `index.html` bằng trình duyệt web
3. Ứng dụng sẽ chạy ngay lập tức

### Cách 2: Sử dụng Live Server (khuyến nghị)
1. Cài đặt VS Code
2. Cài đặt extension "Live Server"
3. Click chuột phải vào file `index.html` → "Open with Live Server"
4. Ứng dụng sẽ chạy tại `http://localhost:5500`

## Hướng dẫn sử dụng lần đầu

### 1. Đăng ký tài khoản
- Mở ứng dụng
- Click "Đăng ký tài khoản mới"
- Nhập thông tin: Tên đăng nhập, Họ tên, Email, Mật khẩu
- Click "Đăng ký"

### 2. Đăng nhập
- Nhập tên đăng nhập và mật khẩu
- Click "Đăng nhập"

### 3. Khám phá giao diện
- Dashboard hiển thị tổng quan hệ thống
- Thanh điều hướng phía trên để chuyển đổi giữa các module
- Mỗi module có các tab con riêng

### 4. Thêm dữ liệu
- Sử dụng nút "Thêm mới" trong mỗi module
- Điền đầy đủ thông tin theo yêu cầu
- Click "Lưu" để hoàn tất

## Các module chính

### 📄 Quản lý Văn bản
- **Văn bản đến**: Quản lý các văn bản nhận được
- **Văn bản đi**: Quản lý các văn bản gửi đi
- Tính năng: Tìm kiếm, lọc theo trạng thái, xuất Excel

### 📅 Lịch Công tác
- **Lịch giảng**: Quản lý lịch giảng dạy
- **Lịch công tác khác**: Quản lý các hoạt động khác
- Tính năng: Chế độ xem đa dạng, màu sắc phân biệt

### 🔬 Nghiên cứu Khoa học
- **Tài liệu giảng dạy**: Quản lý tài liệu giảng dạy
- **Lý lịch khoa học**: Hồ sơ khoa học của giảng viên
- **Nhiệm vụ khoa học**: Theo dõi các nhiệm vụ nghiên cứu

### 💼 Quản lý Tài sản
- Danh sách đầy đủ tài sản của khoa
- Tìm kiếm theo tên, mã tài sản
- Lọc theo tình trạng, ngày nhập
- Cập nhật trạng thái tài sản

### 👥 Quản lý Cán bộ
- Danh sách cán bộ với thông tin đầy đủ
- Hồ sơ chi tiết của từng cán bộ
- Tìm kiếm, sắp xếp theo nhiều tiêu chí

## Dữ liệu mẫu

Ứng dụng đã có sẵn dữ liệu mẫu để trải nghiệm:

### Văn bản
- 2 văn bản đến mẫu
- 1 văn bản đi mẫu

### Tài sản
- 3 tài sản mẫu (máy tính, máy chiếu, bảng tương tác)

### Cán bộ
- 3 cán bộ mẫu với đầy đủ thông tin

## Lưu trữ dữ liệu

- **Local Storage**: Dữ liệu được lưu trong trình duyệt
- **Offline**: Hoạt động không cần internet
- **Bảo mật**: Dữ liệu chỉ lưu cục bộ trên máy tính của bạn

### Backup dữ liệu
Để backup dữ liệu:
1. Mở Developer Tools (F12)
2. Vào tab Application → Local Storage
3. Copy toàn bộ dữ liệu để backup

### Xóa dữ liệu
Để reset ứng dụng:
1. Mở Developer Tools (F12)
2. Vào tab Application → Local Storage
3. Xóa tất cả items có prefix "qlcv_"

## Khắc phục sự cố

### Ứng dụng không tải được
- Kiểm tra trình duyệt có hỗ trợ JavaScript
- Thử tải lại trang (Ctrl+F5)
- Thử trình duyệt khác

### Mất dữ liệu
- Dữ liệu lưu trong Local Storage có thể bị xóa khi:
  - Xóa cache trình duyệt
  - Sử dụng chế độ ẩn danh
  - Cài đặt trình duyệt xóa dữ liệu tự động

### Không thể đăng nhập
- Kiểm tra tên đăng nhập và mật khẩu
- Thử đăng ký tài khoản mới
- Reset dữ liệu nếu cần thiết

## Hỗ trợ

Nếu gặp vấn đề khi sử dụng:
1. Đọc kỹ hướng dẫn này
2. Kiểm tra console lỗi trong Developer Tools
3. Thử reset dữ liệu và sử dụng lại

## Tính năng nâng cao

### Xuất dữ liệu
- Các nút "Xuất Excel" hiện đang trong giai đoạn phát triển
- Sẽ được cập nhật trong các phiên bản tiếp theo

### Upload file
- Tính năng upload file đính kèm đang được phát triển
- Hiện tại chỉ hỗ trợ nhập thông tin text

### In báo cáo
- Tính năng in báo cáo sẽ được thêm vào phiên bản tiếp theo
- Hiện có thể sử dụng chức năng in của trình duyệt (Ctrl+P)

---

**Lưu ý**: Đây là phiên bản demo. Các tính năng sẽ được phát triển thêm dựa trên phản hồi của người dùng.
