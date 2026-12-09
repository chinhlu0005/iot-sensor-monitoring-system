# IoT Sensor Monitoring System

## 1. Giới thiệu

Hệ thống giám sát cảm biến IoT được phát triển cho môn **Phát triển ứng dụng phân tán**.

Hệ thống có khả năng thu thập dữ liệu từ nhiều cảm biến giả lập, truyền tải thông điệp thông qua RabbitMQ, xử lý bất đồng bộ, lưu trữ dữ liệu vào PostgreSQL và tự động phát hiện các giá trị nằm ngoài ngưỡng cấu hình.

Hệ thống được xây dựng theo kiến trúc phân tán, trong đó các dịch vụ hoạt động độc lập và giao tiếp với nhau thông qua REST API và Message Broker.

## 2. Mục tiêu

- Thu thập dữ liệu từ nhiều cảm biến nhiệt độ, độ ẩm và CO₂.
- Xây dựng REST API bằng ASP.NET Core Web API.
- Truyền tải dữ liệu bất đồng bộ thông qua RabbitMQ.
- Xây dựng Monitor Worker để tiếp nhận và xử lý thông điệp.
- Lưu trữ dữ liệu cảm biến vào PostgreSQL.
- Tự động kiểm tra ngưỡng và tạo cảnh báo.
- Đảm bảo tính nhất quán và hạn chế trùng lặp dữ liệu.
- Tra cứu dữ liệu mới nhất và lịch sử dữ liệu cảm biến.
- Xây dựng Web Dashboard bằng React.
- Gửi thông báo và cập nhật dữ liệu gần thời gian thực bằng SignalR.
- Triển khai các dịch vụ bằng Docker Compose.
- Quản lý mã nguồn và báo cáo tiến độ hàng tuần trên GitHub.

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Backend | ASP.NET Core Web API |
| Ngôn ngữ Backend | C# |
| Framework | .NET 10 |
| Monitor Worker | .NET Worker Service |
| IoT Simulator | C# Console Application |
| Database | PostgreSQL 16 |
| Database Driver | Npgsql 11.0.0 |
| Message Broker | RabbitMQ 4 Management |
| RabbitMQ Client | RabbitMQ.Client 7.3.0 |
| Frontend (dự kiến) | React + TypeScript |
| Real-time (dự kiến) | SignalR |
| Deployment | Docker Compose |
| Version Control | Git / GitHub |
| Development Environment | Visual Studio Code |

## 4. Kiến trúc hệ thống

Hệ thống được chia thành các thành phần độc lập:

- **Sensor Simulator:** Giả lập các thiết bị cảm biến và gửi dữ liệu đo đến Sensor API.
- **Sensor API:** Tiếp nhận yêu cầu REST API, quản lý thông tin cảm biến và gửi dữ liệu đến RabbitMQ.
- **RabbitMQ:** Trung gian truyền tải và lưu giữ thông điệp chờ xử lý.
- **Monitor Worker:** Tiếp nhận thông điệp, kiểm tra ngưỡng, lưu dữ liệu đo và tạo bản ghi cảnh báo.
- **PostgreSQL:** Lưu trữ thông tin cảm biến, lịch sử dữ liệu đo và cảnh báo.
- **Notification Service:** Tiếp nhận sự kiện và gửi thông báo đến client (dự kiến).
- **Dashboard Client:** Hiển thị dữ liệu, biểu đồ, trạng thái cảm biến và cảnh báo (dự kiến).

Luồng xử lý hiện tại:

Sensor Simulator → Sensor API → RabbitMQ → Monitor Worker → PostgreSQL.

Notification Service và Dashboard Client sẽ được tích hợp trong các tuần tiếp theo.

## 5. Cấu trúc dự án

- **backend/**
  - Sensor.Api/: Dịch vụ REST API quản lý cảm biến và tiếp nhận dữ liệu.
  - Monitor.Worker/: Dịch vụ xử lý thông điệp, lưu trữ dữ liệu và kiểm tra ngưỡng.
- **frontend/**: Mã nguồn Web Dashboard.
- **iot-simulator/**
  - Sensor.Simulator/: Ứng dụng giả lập cảm biến bằng C#.
- **rabbitmq/**: Thư mục dành cho cấu hình RabbitMQ.
- **database/**
  - init.sql: Khởi tạo cấu trúc cơ sở dữ liệu PostgreSQL.
- **docs/**
  - architecture.md: Tài liệu kiến trúc hệ thống.
  - database-design.md: Tài liệu thiết kế cơ sở dữ liệu.
  - weekly-reports/: Báo cáo tiến độ hàng tuần.
- **compose.yaml**: Cấu hình triển khai PostgreSQL và RabbitMQ.
- **.env**: Cấu hình biến môi trường cục bộ.
- **.gitignore**: Danh sách các file và thư mục không đưa lên GitHub.
- **README.md**: Tài liệu giới thiệu và tiến độ dự án.

## 6. Chức năng hệ thống

### 6.1. Chức năng đã triển khai

- Đăng ký thông tin cảm biến.
- Lấy danh sách và thông tin chi tiết cảm biến.
- Giả lập nhiều cảm biến hoạt động đồng thời.
- Tiếp nhận dữ liệu đo thông qua REST API.
- Kiểm tra tính hợp lệ của dữ liệu đầu vào.
- Gửi dữ liệu vào hàng đợi RabbitMQ.
- Tiếp nhận và xử lý thông điệp bằng Monitor Worker.
- Lưu dữ liệu đo vào PostgreSQL.
- Kiểm tra ngưỡng trên và ngưỡng dưới của cảm biến.
- Tự động tạo bản ghi cảnh báo.
- Xử lý xác nhận thông điệp bằng ACK/NACK.
- Đảm bảo tính nhất quán dữ liệu bằng Transaction.
- Chống lưu trùng dữ liệu khi thông điệp được gửi lại.

### 6.2. Chức năng dự kiến triển khai

- API lấy dữ liệu đo mới nhất.
- API tra cứu lịch sử theo khoảng thời gian.
- API truy vấn danh sách cảnh báo.
- Phát sự kiện cảnh báo thông qua RabbitMQ.
- Web Dashboard giám sát cảm biến.
- Biểu đồ lịch sử dữ liệu.
- Hiển thị trạng thái hoạt động của cảm biến.
- Gửi thông báo gần thời gian thực bằng SignalR.
- Xử lý lỗi và phục hồi kết nối nâng cao.
- Triển khai toàn bộ hệ thống bằng Docker Compose.

## 7. Cơ sở dữ liệu

Hệ thống sử dụng PostgreSQL với ba bảng chính:

| Bảng | Chức năng |
|---|---|
| sensors | Lưu thông tin cảm biến và ngưỡng cảnh báo |
| sensor_readings | Lưu dữ liệu đo và trạng thái cảnh báo |
| alerts | Lưu lịch sử cảnh báo của hệ thống |

Cơ sở dữ liệu sử dụng UUID làm khóa chính, khóa ngoại để đảm bảo tính toàn vẹn và Index để tối ưu truy vấn dữ liệu theo thời gian.

## 8. REST API

### API đã triển khai

| Method | Endpoint | Chức năng |
|---|---|---|
| POST | /sensors | Đăng ký cảm biến |
| GET | /sensors | Lấy danh sách cảm biến |
| GET | /sensors/{id} | Lấy thông tin chi tiết cảm biến |
| POST | /sensors/{id}/readings | Tiếp nhận dữ liệu đo |

### API dự kiến triển khai trong tuần 5

| Method | Endpoint | Chức năng |
|---|---|---|
| GET | /sensors/{id}/readings/latest | Lấy dữ liệu đo mới nhất |
| GET | /sensors/{id}/readings | Tra cứu lịch sử dữ liệu |
| GET | /alerts | Lấy danh sách cảnh báo |

## 9. Tiến độ phát triển

Dự án được thực hiện trong 9 tuần. Mã nguồn và báo cáo tiến độ được cập nhật lên GitHub hàng tuần.

- [x] Tuần 1: Khởi tạo dự án và GitHub.
- [x] Tuần 2: Thiết kế kiến trúc và hạ tầng.
- [x] Tuần 3: Xây dựng Sensor API và IoT Simulator.
- [x] Tuần 4: Xây dựng Monitor Worker và cảnh báo cảm biến.
- [ ] Tuần 5: API truy vấn dữ liệu và sự kiện cảnh báo.
- [ ] Tuần 6: Xây dựng Frontend Dashboard.
- [ ] Tuần 7: Notification Service và SignalR.
- [ ] Tuần 8: Tăng độ tin cậy và kiểm thử hệ thống.
- [ ] Tuần 9: Hoàn thiện triển khai, tài liệu và báo cáo.

### Tuần 1 – Khởi tạo dự án

- Khởi tạo Git và GitHub.
- Tạo cấu trúc thư mục dự án.
- Cấu hình .gitignore.
- Viết tài liệu README.
- Xác định công nghệ và phạm vi triển khai.

### Tuần 2 – Kiến trúc và hạ tầng

- Thiết kế kiến trúc hệ thống phân tán.
- Thiết kế cơ sở dữ liệu PostgreSQL.
- Xây dựng file database/init.sql.
- Cấu hình PostgreSQL và RabbitMQ bằng Docker Compose.
- Kiểm thử hàng đợi sensor.readings.
- Khởi tạo ASP.NET Core Sensor API.

### Tuần 3 – Sensor API và IoT Simulator

- Xây dựng REST API quản lý cảm biến.
- Xây dựng API tiếp nhận dữ liệu đo.
- Kết nối PostgreSQL và RabbitMQ.
- Xây dựng RabbitMQ Publisher.
- Xây dựng ứng dụng Sensor Simulator bằng C#.
- Giả lập dữ liệu nhiệt độ, độ ẩm và CO₂.
- Kiểm thử luồng truyền dữ liệu từ Simulator đến RabbitMQ.

### Tuần 4 – Monitor Worker và cảnh báo cảm biến

- Khởi tạo Monitor.Worker bằng .NET 10.
- Xây dựng Model tiếp nhận thông điệp JSON.
- Xây dựng ReadingRepository.
- Xây dựng RabbitMQ Consumer.
- Tiếp nhận và xử lý dữ liệu bất đồng bộ.
- Lưu dữ liệu đo vào PostgreSQL.
- Kiểm tra ngưỡng trên và ngưỡng dưới.
- Tự động tạo bản ghi cảnh báo.
- Sử dụng Transaction để đảm bảo tính nhất quán dữ liệu.
- Áp dụng ACK/NACK để xác nhận thông điệp.
- Áp dụng Idempotency để chống lưu trùng dữ liệu.
- Khắc phục lỗi kết nối và xác thực PostgreSQL.
- Kiểm thử tích hợp hệ thống.

### Tuần 5 – API truy vấn và sự kiện cảnh báo

- Xây dựng API lấy dữ liệu mới nhất của từng cảm biến.
- Xây dựng API tra cứu lịch sử theo khoảng thời gian.
- Xây dựng API truy vấn danh sách cảnh báo.
- Phát sự kiện cảnh báo thông qua RabbitMQ.
- Kiểm thử các API và luồng sự kiện.

### Tuần 6 – Frontend Dashboard

- Khởi tạo dự án React và TypeScript.
- Xây dựng giao diện tổng quan hệ thống.
- Hiển thị danh sách cảm biến.
- Hiển thị giá trị đo mới nhất.
- Xây dựng biểu đồ lịch sử.
- Hiển thị danh sách và trạng thái cảnh báo.
- Tích hợp Frontend với Backend API.

### Tuần 7 – Notification Service và SignalR

- Xây dựng Notification Service.
- Tiếp nhận sự kiện từ RabbitMQ.
- Tích hợp SignalR.
- Gửi cảnh báo đến Dashboard Client.
- Cập nhật dữ liệu gần thời gian thực.
- Kiểm thử kết nối và thông báo.

### Tuần 8 – Độ tin cậy và kiểm thử

- Hoàn thiện cơ chế Retry.
- Xây dựng Dead Letter Queue.
- Bổ sung Publisher Confirms.
- Kiểm thử mất kết nối và phục hồi dịch vụ.
- Kiểm thử nhiều cảm biến hoạt động đồng thời.
- Kiểm thử hiệu năng và tính ổn định.
- Rà soát bảo mật và cấu hình hệ thống.

### Tuần 9 – Hoàn thiện dự án

- Tích hợp toàn bộ dịch vụ.
- Hoàn thiện Docker Compose.
- Tối ưu mã nguồn và giao diện.
- Kiểm thử toàn bộ chức năng.
- Hoàn thiện tài liệu hướng dẫn sử dụng.
- Tổng hợp báo cáo đồ án.
- Chuẩn bị trình bày và demo sản phẩm.

## 10. Kết quả kiểm thử

Kết quả ghi nhận tại một thời điểm kiểm thử trong tuần 4:

| Nội dung | Kết quả |
|---|---|
| Số cảm biến đã đăng ký | 4 |
| Tổng dữ liệu đo | 234 |
| Tổng cảnh báo | 86 |
| RabbitMQ Consumer | 1 |
| Thông điệp đang chờ | 0 |
| Thông điệp chưa ACK | 0 |
| Kiểm thử lưu trữ dữ liệu | Thành công |
| Kiểm thử ngưỡng cảnh báo | Thành công |
| Kiểm thử tính nhất quán | Thành công |
| Kiểm thử chống trùng dữ liệu | Thành công |

Các số liệu trên là kết quả tại thời điểm kiểm thử và có thể thay đổi khi hệ thống tiếp tục hoạt động.

## 11. Cấu hình và môi trường triển khai

| Dịch vụ | Địa chỉ |
|---|---|
| Sensor API | http://localhost:5000 |
| PostgreSQL | localhost:5433 |
| RabbitMQ | localhost:5672 |
| RabbitMQ Management | http://localhost:15672 |

Yêu cầu môi trường:

- .NET SDK 10.
- Docker Desktop.
- Visual Studio Code.
- Git.
- File .env được cấu hình hợp lệ.

Thông tin xác thực PostgreSQL và RabbitMQ được quản lý thông qua biến môi trường và .NET User Secrets, không lưu trực tiếp trong mã nguồn.

## 12. Báo cáo tiến độ hàng tuần

Các báo cáo được lưu tại thư mục docs/weekly-reports/.

- [Tuần 1 – Khởi tạo dự án](docs/weekly-reports/week-01.md)
- [Tuần 2 – Kiến trúc và hạ tầng](docs/weekly-reports/week-02.md)
- [Tuần 3 – Sensor API và IoT Simulator](docs/weekly-reports/week-03.md)
- [Tuần 4 – Monitor Worker và cảnh báo](docs/weekly-reports/week-04.md)

## 13. Trạng thái dự án

- Tổng thời gian thực hiện: 9 tuần.
- Tiến độ triển khai hiện tại: 4/9 tuần.
- Tiến độ theo kế hoạch: 44,44%.
- Giai đoạn hiện tại: Hoàn thiện và chốt tuần 4.
- Giai đoạn tiếp theo: API truy vấn dữ liệu và sự kiện cảnh báo.

Dự án đang trong quá trình phát triển và được cập nhật mã nguồn, kiểm thử và báo cáo tiến độ hàng tuần trên GitHub.