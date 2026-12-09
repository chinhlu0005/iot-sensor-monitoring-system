# Báo cáo tiến độ - Tuần 3

## Đề tài
Hệ thống giám sát cảm biến IoT

## 1. Công việc đã thực hiện

- Xây dựng ASP.NET Core Sensor API bằng .NET 10.
- Kết nối PostgreSQL qua Npgsql.
- Cấu hình thông tin kết nối bằng User Secrets.
- Xây dựng API đăng ký cảm biến.
- Xây dựng API lấy danh sách và chi tiết cảm biến.
- Kiểm tra dữ liệu đầu vào và ngưỡng cảnh báo.
- Tích hợp RabbitMQ.Client 7.3.0.
- Xây dựng API nhận dữ liệu đo và gửi vào RabbitMQ.
- Xây dựng C# Sensor Simulator.
- Mô phỏng cảm biến nhiệt độ, độ ẩm và CO2.
- Kiểm thử gửi dữ liệu tự động theo chu kỳ.

## 2. Kết quả

- Sensor API kết nối PostgreSQL thành công.
- Đăng ký và truy vấn cảm biến thành công.
- Kiểm thử dữ liệu không hợp lệ trả về HTTP 400.
- API nhận dữ liệu đo trả về HTTP 202.
- RabbitMQ tiếp nhận thông điệp JSON.
- PostgreSQL có 4 cảm biến đã đăng ký.
- Simulator phát hiện giá trị vượt ngưỡng khi giả lập.

## 3. Hạn chế

- Chưa có Monitor Worker xử lý RabbitMQ.
- Dữ liệu đo chưa được lưu vào PostgreSQL.
- Chưa phát sinh cảnh báo từ phía máy chủ.
- Chưa có Notification Service và Dashboard.

## 4. Kế hoạch Tuần 4

- Xây dựng Monitor Worker bằng C#.
- Đọc thông điệp từ RabbitMQ.
- Kiểm tra dữ liệu cảm biến.
- Lưu dữ liệu đo vào PostgreSQL.
- Phát hiện giá trị vượt ngưỡng.
- Tạo bản ghi cảnh báo.
- Kiểm thử xử lý thông điệp và lỗi.
```