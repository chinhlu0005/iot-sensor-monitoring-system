# BÁO CÁO TIẾN ĐỘ TUẦN 6

**Dự án:** IoT Sensor Monitoring System
**Tuần:** 6
**Chủ đề:** Hoàn thiện quản lý cảnh báo và triển khai hệ thống bằng Docker

## 1. Mục tiêu tuần 6

- Hoàn thiện API quản lý cảnh báo cảm biến.
- Bổ sung chức năng lọc trạng thái, phân trang và xử lý cảnh báo.
- Cải thiện giao diện dashboard và hiển thị đơn vị đo.
- Đóng gói các thành phần của hệ thống bằng Docker.
- Kiểm tra khả năng khởi động và hoạt động của hệ thống sau khi build.

## 2. Công nghệ sử dụng

- Backend: ASP.NET Core Web API, .NET 10.
- Frontend: React, Vite.
- Cơ sở dữ liệu: PostgreSQL.
- Message broker: RabbitMQ.
- Xử lý dữ liệu: Monitor Worker và Sensor Simulator.
- Triển khai: Docker, Docker Compose, Nginx.

## 3. Các chức năng đã triển khai

### 3.1. API quản lý cảnh báo

- Bổ sung các tham số lọc và phân trang cho API `GET /alerts`, gồm `sensorId`, `from`, `to`, `page`, `pageSize` và `isResolved`.
- Trả về thông tin phân trang, tổng số cảnh báo, số cảnh báo chưa xử lý, số cảnh báo đã xử lý và dữ liệu của trang hiện tại.
- Bổ sung API `PATCH /alerts/{alertId}/resolve` để đánh dấu cảnh báo đã xử lý.

### 3.2. Giao diện dashboard

- Bổ sung bộ lọc trạng thái cảnh báo: tất cả, chưa xử lý và đã xử lý.
- Bổ sung hiển thị phân trang và nút xử lý cảnh báo.
- Hiển thị đơn vị đo phù hợp với dữ liệu cảm biến như ppm, %, °C.
- Duy trì chức năng cập nhật dữ liệu định kỳ trên dashboard.

### 3.3. Đóng gói bằng Docker

- Bổ sung Dockerfile cho Sensor API, Monitor Worker và Sensor Simulator.
- Bổ sung Dockerfile cho frontend sử dụng Node.js để build và Nginx để phục vụ ứng dụng.
- Bổ sung cấu hình Nginx để hỗ trợ điều hướng SPA.
- Cập nhật `compose.yaml` để phối hợp các dịch vụ của hệ thống.

## 4. Kết quả kiểm thử

| Hạng mục                        | Kết quả thực tế                                                 | Đánh giá |
| ------------------------------- | --------------------------------------------------------------- | -------- |
| `docker compose config --quiet` | Không xuất hiện lỗi cấu hình                                    | Đạt      |
| Build 4 image Docker            | Build hoàn tất, 51/51 bước                                      | Đạt      |
| Khởi động Docker Compose        | 6 container ở trạng thái `Up`; PostgreSQL và RabbitMQ `Healthy` | Đạt      |
| Frontend                        | HTTP 200 tại cổng 3001                                          | Đạt      |
| API danh sách cảm biến          | Trả về 4 cảm biến                                               | Đạt      |
| API danh sách cảnh báo          | Trả về dữ liệu và thông tin phân trang                          | Đạt      |
| Lọc cảnh báo chưa xử lý         | Tổng 1.407; trả về 5 mục trên trang đầu, tất cả đúng trạng thái | Đạt      |
| Lọc cảnh báo đã xử lý           | Tổng 4; trả về đủ 4 mục, tất cả đúng trạng thái                 | Đạt      |
| Kiểm tra định dạng Git          | `git diff --check` không phát hiện lỗi định dạng                | Đạt      |

Trong quá trình kiểm thử, hệ thống tiếp tục nhận dữ liệu từ simulator và phát sinh cảnh báo khi giá trị cảm biến vượt ngưỡng. Số lượng cảnh báo chưa xử lý thay đổi theo thời gian do simulator tiếp tục hoạt động.

**Giới hạn kiểm thử:** Các kết quả trên chưa xác nhận đầy đủ mọi trường hợp lọc theo khoảng thời gian, lọc theo cảm biến, xử lý cảnh báo qua giao diện và kiểm thử trực tiếp toàn bộ luồng frontend. Các chức năng này cần được kiểm tra bổ sung nếu yêu cầu báo cáo phải bao phủ toàn bộ trường hợp sử dụng.

## 5. Ảnh minh chứng cần bổ sung

1. Dashboard hiển thị dữ liệu cảm biến.
2. Danh sách cảnh báo và bộ lọc trạng thái.
3. Kết quả API `/sensors`.
4. Kết quả API `/alerts` có thông tin phân trang.
5. Kết quả kiểm thử hai bộ lọc trạng thái.
6. Kết quả build Docker thành công.
7. Kết quả `docker compose ps` cho thấy trạng thái các dịch vụ.

Chỉ sử dụng ảnh chụp thực tế của hệ thống; không dùng ảnh minh họa thay cho kết quả kiểm thử.

## 6. Khó khăn và hướng xử lý

- Hệ thống liên tục phát sinh cảnh báo khi simulator tạo dữ liệu vượt ngưỡng. Việc phân trang và lọc trạng thái giúp quản lý danh sách cảnh báo dễ dàng hơn.
- Cần kiểm tra sự tương thích giữa cấu hình Docker, biến môi trường và các dịch vụ phụ thuộc.
- Cần tiếp tục kiểm thử các trường hợp biên của bộ lọc và thao tác xử lý cảnh báo.

## 7. Kế hoạch tuần 7

- Kiểm thử đầy đủ các bộ lọc theo cảm biến và thời gian.
- Kiểm tra thao tác đánh dấu cảnh báo đã xử lý từ giao diện.
- Kiểm tra xử lý lỗi khi API hoặc dịch vụ phụ thuộc không khả dụng.
- Hoàn thiện tài liệu triển khai và hướng dẫn chạy hệ thống.
- Rà soát mã nguồn, cập nhật báo cáo và chuẩn bị bản demo.

## 8. Kết luận

Trong tuần 6, dự án đã bổ sung các chức năng quản lý cảnh báo, hoàn thiện một số thành phần giao diện và đóng gói các dịch vụ bằng Docker. Kết quả kiểm thử xác nhận bốn image Docker build thành công, các container khởi động được, frontend phản hồi HTTP 200 và các API chính trả về dữ liệu. Hai bộ lọc trạng thái cảnh báo cũng vượt qua các kiểm tra đã thực hiện.

Các trường hợp kiểm thử chưa thực hiện đầy đủ sẽ tiếp tục được bổ sung trong tuần tiếp theo.
