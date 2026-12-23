# BÁO CÁO TIẾN ĐỘ TUẦN 7

**Dự án:** IoT Sensor Monitoring System  
**Tuần:** 7  
**Chủ đề:** Kiểm thử tích hợp toàn hệ thống và xác nhận khả năng vận hành

## 1. Mục tiêu tuần 7

- Kiểm thử tích hợp các dịch vụ của hệ thống IoT.
- Xác minh khả năng thu thập, truyền nhận và lưu trữ dữ liệu cảm biến.
- Kiểm tra hoạt động của API cảm biến, API lịch sử và API cảnh báo.
- Kiểm tra khả năng phát hiện dữ liệu vượt ngưỡng và tạo cảnh báo.
- Xác nhận giao diện dashboard hoạt động và cập nhật dữ liệu định kỳ.
- Tổng hợp kết quả kiểm thử làm cơ sở hoàn thiện đồ án.

## 2. Công nghệ sử dụng

- Backend: ASP.NET Core, .NET 10, C#.
- Frontend: React, Vite, JavaScript, Recharts.
- Cơ sở dữ liệu: PostgreSQL.
- Message broker: RabbitMQ.
- Xử lý dữ liệu: Monitor Worker.
- Sinh dữ liệu kiểm thử: Sensor Simulator.
- Triển khai: Docker, Docker Compose, Nginx.

## 3. Phạm vi kiểm thử

### 3.1. Kiểm thử môi trường triển khai

Kiểm tra trạng thái các dịch vụ bằng lệnh `docker compose ps`.

Các dịch vụ được kiểm tra gồm:

- Sensor API.
- Monitor Worker.
- PostgreSQL.
- RabbitMQ.
- Sensor Simulator.
- Frontend.

Kết quả cho thấy cả 6 container đều ở trạng thái `Up`. PostgreSQL và RabbitMQ có trạng thái `healthy` tại thời điểm kiểm tra.

### 3.2. Kiểm thử luồng dữ liệu cảm biến

Luồng xử lý dữ liệu được kiểm tra theo kiến trúc:

`Sensor Simulator → Sensor API → RabbitMQ → Monitor Worker → PostgreSQL → API → Frontend`

Sensor Simulator tiếp tục sinh dữ liệu định kỳ và gửi đến API. Log của simulator ghi nhận các yêu cầu gửi dữ liệu thành công với HTTP 202.

Log của Monitor Worker ghi nhận việc lưu readings và phát hiện các giá trị vượt ngưỡng. Các trường hợp được ghi nhận gồm:

- Nhiệt độ vượt ngưỡng 18–35 °C.
- Độ ẩm vượt ngưỡng 40–75%.
- CO₂ vượt ngưỡng 400–1000 ppm.

Các kết quả trên cung cấp bằng chứng cho hoạt động tiếp nhận dữ liệu, xử lý và lưu readings của hệ thống. Tuy nhiên, việc kiểm tra trực tiếp trạng thái hàng đợi RabbitMQ chưa được thực hiện trong đợt kiểm thử này.

### 3.3. Kiểm thử API cảm biến

Thực hiện truy vấn:

`GET /sensors`

Kết quả trả về 4 cảm biến:

1. IoT Demo - CO2.
2. IoT Demo - Do am.
3. IoT Demo - Nhiet do.
4. Cam bien nhiet do phong A.

Kết quả được xác nhận bằng dữ liệu JSON trả về từ API và kiểm tra bằng PowerShell.

### 3.4. Kiểm thử API lịch sử readings

Thực hiện truy vấn lịch sử của cảm biến CO₂:

`GET /sensors/{sensorId}/readings?page=1&pageSize=5`

Kết quả kiểm thử:

- HTTP 200.
- Tổng số readings: 2.540 tại thời điểm kiểm tra.
- Kích thước trang: 5.
- Tổng số trang: 508.
- Dữ liệu trả về bao gồm `readingId`, `sensorId`, `value`, `recordedAt` và `isAlert`.

Kết quả cho thấy API lịch sử trả về dữ liệu và thông tin phân trang đúng cấu trúc. Một số readings có `isAlert = true` khi giá trị CO₂ vượt ngưỡng cấu hình.

### 3.5. Kiểm thử API cảnh báo

Thực hiện truy vấn:

`GET /alerts?page=1&pageSize=5`

Kết quả kiểm thử ghi nhận:

- API trả về dữ liệu thành công.
- Có thông tin phân trang.
- Có tổng số cảnh báo, số cảnh báo chưa xử lý và số cảnh báo đã xử lý.
- Tại một thời điểm kiểm tra, hệ thống có 3.013 cảnh báo, trong đó 2.990 cảnh báo chưa xử lý và 23 cảnh báo đã xử lý.

Số lượng cảnh báo có thể thay đổi theo thời gian do simulator tiếp tục gửi dữ liệu và worker phát hiện các giá trị vượt ngưỡng.

### 3.6. Kiểm thử frontend

Truy cập frontend tại:

`http://localhost:3001`

Kết quả kiểm thử:

- Frontend phản hồi HTTP 200.
- Dashboard hiển thị và vận hành bình thường theo xác nhận thực tế.
- Chức năng lịch sử, lọc dữ liệu, phân trang và quản lý cảnh báo đã được kiểm tra trong các bước trước.
- Người thực hiện xác nhận dữ liệu trên giao diện tự cập nhật và hệ thống vận hành ổn định trong quá trình kiểm thử.

### 3.7. Kiểm thử build frontend

Thực hiện:

`npm run build`

Kết quả:

- 619 modules được xử lý.
- Quá trình build hoàn tất trong khoảng 530 ms.
- Các file HTML, CSS và JavaScript được tạo trong thư mục `dist`.

Build xuất hiện cảnh báo về kích thước JavaScript sau minification lớn hơn 500 kB. Đây là cảnh báo tối ưu hiệu năng, không phải lỗi build. Có thể xem xét code splitting hoặc dynamic import trong giai đoạn tối ưu tiếp theo.

## 4. Tổng hợp kết quả kiểm thử

| Hạng mục | Kết quả thực tế | Đánh giá |
|---|---|---|
| Docker Compose | 6 container ở trạng thái `Up` | Đạt |
| PostgreSQL | Trạng thái `healthy` | Đạt |
| RabbitMQ | Trạng thái `healthy` | Đạt |
| Sensor Simulator | Gửi dữ liệu với HTTP 202 | Đạt |
| Monitor Worker | Log ghi nhận lưu readings và phát hiện giá trị vượt ngưỡng | Đạt |
| API danh sách cảm biến | Trả về 4 cảm biến | Đạt |
| API lịch sử readings | HTTP 200, có dữ liệu và phân trang | Đạt |
| API cảnh báo | Trả về dữ liệu và thống kê trạng thái | Đạt |
| Frontend | HTTP 200, giao diện vận hành bình thường | Đạt |
| Cập nhật dữ liệu giao diện | Đã xác nhận trong quá trình kiểm thử thực tế | Đạt |
| Build frontend | Hoàn tất, có cảnh báo kích thước bundle | Đạt, cần tối ưu thêm |
| Kiểm tra định dạng Git | `git diff --check` không báo lỗi | Đạt |

## 5. Khó khăn và hướng xử lý

### 5.1. Kiểm tra số lượng cảm biến bằng PowerShell

Trong một lần kiểm tra, thuộc tính `.Count` cho kết quả không phản ánh số lượng cảm biến do cách xử lý cấu trúc JSON trong phiên PowerShell.

Sau khi truy vấn và kiểm tra lại dữ liệu, API xác nhận trả về đủ 4 cảm biến. Không cần sửa backend cho vấn đề này.

### 5.2. Kiểm tra endpoint lịch sử

Một lần kiểm tra ban đầu trả HTTP 404 do URL được tạo từ giá trị ID chưa được tách chính xác. Sau khi sử dụng ID của cảm biến CO₂ trực tiếp, endpoint lịch sử trả HTTP 200 và dữ liệu phân trang bình thường.

### 5.3. Kích thước bundle frontend

Quá trình build cảnh báo file JavaScript lớn hơn ngưỡng 500 kB. Hệ thống vẫn build thành công. Việc chia nhỏ bundle và tối ưu tải tài nguyên có thể được thực hiện trong giai đoạn cải thiện hiệu năng.

## 6. Ảnh minh chứng cần bổ sung

1. Kết quả `docker compose ps` thể hiện trạng thái 6 container.
2. Log Sensor Simulator gửi dữ liệu thành công.
3. Log Monitor Worker lưu readings và phát hiện cảnh báo.
4. Kết quả API `/sensors` trả về 4 cảm biến.
5. Kết quả API lịch sử readings trả HTTP 200 và thông tin phân trang.
6. Kết quả API `/alerts` với thông tin phân trang và thống kê cảnh báo.
7. Dashboard hiển thị dữ liệu và cập nhật định kỳ.
8. Kết quả `npm run build`.

Chỉ sử dụng ảnh chụp thực tế từ môi trường kiểm thử. Không đưa thông tin nhạy cảm, mật khẩu hoặc nội dung file `.env` vào báo cáo.

## 7. Kết luận

Trong tuần 7, dự án đã hoàn thành đợt kiểm thử tích hợp chính. Kết quả xác nhận các container hoạt động, simulator gửi dữ liệu, worker lưu readings và phát hiện giá trị vượt ngưỡng, các API chính trả về dữ liệu và frontend vận hành bình thường.

API lịch sử đã được kiểm tra với kết quả HTTP 200, dữ liệu phân trang và trạng thái cảnh báo. Frontend build thành công, tuy còn cảnh báo về kích thước bundle cần được xem xét tối ưu.

Nhìn chung, hệ thống đáp ứng các mục tiêu kiểm thử tích hợp đã thực hiện. Việc kiểm tra trực tiếp hàng đợi RabbitMQ, xử lý tình huống dịch vụ không khả dụng và tối ưu hiệu năng frontend vẫn là các nội dung có thể bổ sung để tăng độ tin cậy và chất lượng của đồ án.
