# Báo cáo tiến độ tuần 4 – Monitor Worker và cảnh báo cảm biến

## 1. Mục tiêu

- Xây dựng dịch vụ Monitor Worker độc lập.
- Tiếp nhận dữ liệu cảm biến từ RabbitMQ.
- Xử lý và lưu trữ dữ liệu vào PostgreSQL.
- Kiểm tra ngưỡng và tạo cảnh báo tự động.
- Đảm bảo dữ liệu không bị lưu trùng khi thông điệp được gửi lại.

## 2. Công việc đã thực hiện

- Khởi tạo project Monitor.Worker sử dụng .NET 10.
- Cài đặt Npgsql 11.0.0 và RabbitMQ.Client 7.3.0.
- Xây dựng SensorReadingMessage để tiếp nhận dữ liệu JSON.
- Xây dựng ReadingRepository để lưu trữ dữ liệu.
- Xây dựng RabbitMQ Consumer cho hàng đợi sensor.readings.
- Áp dụng cơ chế ACK/NACK thủ công.
- Kiểm tra giá trị cảm biến theo ngưỡng cấu hình.
- Lưu dữ liệu đo và cảnh báo trong cùng một Transaction.
- Sử dụng ON CONFLICT DO NOTHING để chống trùng dữ liệu.
- Cấu hình Dependency Injection và User Secrets.

## 3. Kết quả kiểm thử

Tại thời điểm kiểm thử:

| Nội dung | Kết quả |
|---|---|
| Số cảm biến đã đăng ký | 4 |
| Số dữ liệu đo đã lưu | 234 |
| Số cảnh báo đã tạo | 86 |
| RabbitMQ Consumer | 1 |
| Thông điệp đang chờ | 0 |
| Thông điệp chưa xác nhận | 0 |
| Kiểm thử chống trùng dữ liệu | Thành công |
| Kiểm thử tính nhất quán dữ liệu | Thành công |

Sau khi gửi lại thông điệp có readingId đã tồn tại, hệ thống phát hiện dữ liệu trùng lặp và không tạo thêm dữ liệu đo hoặc cảnh báo.

## 4. Khó khăn và cách khắc phục

- Lỗi kết nối RabbitMQ: kiểm tra Docker, cổng kết nối và đồng bộ thông tin xác thực.
- Lỗi PostgreSQL 28P01: đồng bộ mật khẩu thực tế trong PostgreSQL với cấu hình ứng dụng.
- Lỗi không tìm thấy compose.yaml: chuẩn hóa thư mục làm việc trong VS Code.

## 5. Kiến thức đạt được

- Xây dựng dịch vụ xử lý nền bằng BackgroundService.
- Giao tiếp bất đồng bộ thông qua Message Broker.
- Quản lý xác nhận thông điệp bằng ACK/NACK.
- Đảm bảo tính nhất quán dữ liệu bằng Transaction.
- Áp dụng Idempotency trong hệ thống phân tán.
- Quản lý cấu hình và thông tin xác thực an toàn.

## 6. Kế hoạch tuần 5

- Xây dựng API truy vấn dữ liệu đo mới nhất.
- Xây dựng API tra cứu lịch sử theo khoảng thời gian.
- Xây dựng API truy vấn danh sách cảnh báo.
- Phát sự kiện cảnh báo thông qua RabbitMQ.
- Kiểm thử các API và luồng sự kiện.

## 7. Kết luận

Hoàn thành các chức năng chính của Monitor Worker. Hệ thống có khả năng tiếp nhận, xử lý, lưu trữ dữ liệu cảm biến và tự động tạo cảnh báo khi giá trị nằm ngoài ngưỡng cấu hình.