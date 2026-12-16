# BÁO CÁO TIẾN ĐỘ TUẦN 5
## Dự án: Hệ thống giám sát IoT

- **Tuần thực hiện:** Tuần 5/9
- **Tên dự án:** IoT Sensor Monitoring System
- **Công nghệ sử dụng:** C# / ASP.NET Core, PostgreSQL, RabbitMQ, Docker, React, Vite, JavaScript, CSS.
- **Trạng thái:** Đã triển khai các API truy vấn dữ liệu và giao diện Dashboard; tiếp tục kiểm thử, hoàn thiện tích hợp.

---

## 1. Mục tiêu tuần 5

Tuần 5 tập trung phát triển chức năng truy vấn dữ liệu cảm biến và hiển thị thông tin giám sát trên giao diện người dùng.

Các mục tiêu chính:

1. Xây dựng và kiểm tra API lấy danh sách cảm biến.
2. Xây dựng API lấy dữ liệu đo mới nhất của từng cảm biến.
3. Xây dựng API truy vấn lịch sử dữ liệu có phân trang và lọc theo thời gian.
4. Cung cấp API lấy danh sách cảnh báo.
5. Xây dựng giao diện Dashboard bằng React để hiển thị dữ liệu từ backend.
6. Hiển thị biểu đồ lịch sử, bảng dữ liệu đo và danh sách cảnh báo.
7. Kiểm tra kết nối giữa frontend, backend và cơ sở dữ liệu PostgreSQL.

## 2. Công nghệ và kiến trúc hệ thống

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| Backend API | C# / ASP.NET Core | Cung cấp API cho frontend và tiếp nhận dữ liệu đo |
| Cơ sở dữ liệu | PostgreSQL | Lưu thông tin cảm biến, dữ liệu đo và cảnh báo |
| Message Broker | RabbitMQ | Truyền thông điệp dữ liệu cảm biến |
| Frontend | React, Vite, JavaScript, CSS | Hiển thị Dashboard và hỗ trợ tra cứu dữ liệu |
| Biểu đồ | Recharts | Trực quan hóa lịch sử dữ liệu cảm biến |
| Môi trường | Docker | Hỗ trợ triển khai các dịch vụ của hệ thống |

## 3. Các chức năng đã triển khai

### 3.1. API quản lý và truy vấn cảm biến

Backend cung cấp API lấy danh sách cảm biến đang được quản lý.

- Endpoint: `GET /sensors`
- Kết quả kiểm tra: API trả về danh sách 4 cảm biến trên giao diện hiện tại.
- Thông tin hiển thị gồm tên cảm biến, mã định danh, giá trị đo mới nhất, đơn vị và thời gian ghi nhận khi dữ liệu có sẵn.

Frontend sử dụng dữ liệu từ API để tạo danh sách cảm biến trên Dashboard.

### 3.2. API lấy dữ liệu mới nhất

- Endpoint: `GET /sensors/{sensorId}/readings/latest`

Chức năng cho phép truy vấn số đo mới nhất của một cảm biến dựa trên mã định danh.

Dashboard hiển thị các giá trị đo mới nhất của các cảm biến, ví dụ cảm biến CO₂, độ ẩm và nhiệt độ. Các giá trị được trình bày kèm đơn vị đo tương ứng.

### 3.3. API truy vấn lịch sử dữ liệu

- Endpoint: `GET /sensors/{sensorId}/readings`
- Tham số phân trang: `page`, `pageSize`
- Tham số lọc: `from`, `to`

API hỗ trợ truy vấn dữ liệu lịch sử theo từng cảm biến, giới hạn số bản ghi mỗi trang và lọc dữ liệu theo khoảng thời gian.

Dữ liệu phản hồi có cấu trúc phân trang, gồm các thông tin như số trang hiện tại, kích thước trang, tổng số bản ghi, tổng số trang và danh sách dữ liệu.

Ví dụ truy vấn:

`GET /sensors/{sensorId}/readings?page=1&pageSize=20`

Ví dụ truy vấn có lọc thời gian:

`GET /sensors/{sensorId}/readings?page=1&pageSize=20&from=...&to=...`

Frontend đã tích hợp các chức năng:

- Chọn thời gian bắt đầu và kết thúc.
- Lọc lịch sử theo khoảng thời gian.
- Xóa bộ lọc để xem lại dữ liệu.
- Chuyển trang trước và trang sau.
- Hiển thị số lượng bản ghi và biểu đồ đường.
- Tự tải lại dữ liệu lịch sử theo chu kỳ 7 giây.

### 3.4. API danh sách cảnh báo

- Endpoint: `GET /alerts`

API trả về danh sách cảnh báo liên quan đến các cảm biến. Dữ liệu cảnh báo có các thông tin như mã cảnh báo, cảm biến liên quan, nội dung, giá trị đo, thời gian ghi nhận và trạng thái khi có trong phản hồi.

Trong quá trình kiểm tra, phản hồi API cảnh báo hiển thị tổng cộng 86 bản ghi. Dashboard đã hiển thị bảng danh sách cảnh báo nhận từ backend.

Cần tiếp tục kiểm tra quy tắc xác định cảnh báo đang hoạt động và cảnh báo đã xử lý để bảo đảm thẻ thống kê trên Dashboard phản ánh chính xác trạng thái thực tế.

### 3.5. Xây dựng giao diện Dashboard

Frontend được phát triển bằng React và Vite, kết nối đến backend ASP.NET Core.

Các thành phần đã hiển thị trên giao diện:

- Thẻ tổng số cảm biến.
- Trạng thái phản hồi của backend.
- Thẻ thống kê cảnh báo.
- Danh sách cảm biến và số đo mới nhất.
- Khu vực lịch sử dữ liệu của cảm biến được chọn.
- Biểu đồ đường biểu diễn giá trị theo thời gian.
- Bảng lịch sử gồm thời gian, giá trị và trạng thái.
- Bộ lọc thời gian, nút xóa bộ lọc và phân trang.
- Bảng danh sách cảnh báo.
- Cơ chế tự cập nhật dữ liệu mỗi 7 giây.

Các chức năng trên đã được quan sát trên giao diện trình duyệt tại địa chỉ phát triển `http://localhost:5173`.

## 4. Kết quả kiểm thử

| STT | Nội dung kiểm thử | Kết quả ghi nhận |
|---|---|---|
| 1 | Truy cập Dashboard frontend | Đạt – giao diện hiển thị trên trình duyệt |
| 2 | Gọi API danh sách cảm biến | Đạt – hiển thị 4 cảm biến |
| 3 | Truy vấn số đo mới nhất | Đạt – Dashboard hiển thị giá trị đo |
| 4 | Truy vấn lịch sử dữ liệu | Đạt – bảng lịch sử và biểu đồ được hiển thị |
| 5 | Lọc theo khoảng thời gian | Đã triển khai giao diện; cần kiểm tra thêm các trường hợp biên |
| 6 | Phân trang lịch sử | Đã triển khai giao diện; cần xác nhận đầy đủ dữ liệu ở các trang |
| 7 | Truy vấn danh sách cảnh báo | Đạt – API trả về dữ liệu, Dashboard hiển thị danh sách |
| 8 | Tự cập nhật dữ liệu | Đã triển khai chu kỳ 7 giây; cần kiểm tra bằng cách theo dõi dữ liệu mới |
| 9 | Luồng RabbitMQ → Worker → PostgreSQL | Cần kiểm thử tích hợp riêng để xác nhận toàn bộ luồng |
| 10 | Kiểm tra dữ liệu rỗng và lỗi API | Cần kiểm thử bổ sung |

### Nhận xét

Giao diện Dashboard đã kết nối được với backend và hiển thị dữ liệu cảm biến, lịch sử đo và cảnh báo. Các thành phần chính phục vụ giám sát dữ liệu đã được triển khai.

Tuy nhiên, việc giao diện hiển thị dữ liệu không tự chứng minh toàn bộ luồng xử lý thông điệp hoặc tất cả trường hợp kiểm thử đã thành công. Những phần này cần được kiểm tra riêng và bổ sung kết quả thực tế trước khi chốt báo cáo.

## 5. Ảnh minh chứng cần chụp

Các ảnh minh chứng cần được chụp trực tiếp từ môi trường chạy dự án.

| Mã ảnh | Nội dung ảnh | Mục đích |
|---|---|---|
| Hình 5.1 | Toàn bộ Dashboard hiển thị 4 cảm biến | Minh chứng giao diện và kết nối API |
| Hình 5.2 | Chi tiết một thẻ cảm biến có giá trị đo mới nhất | Minh chứng truy vấn số đo mới nhất |
| Hình 5.3 | Biểu đồ lịch sử và bảng dữ liệu đo | Minh chứng chức năng lịch sử |
| Hình 5.4 | Hai trường thời gian đã nhập và kết quả sau khi nhấn lọc | Minh chứng lọc thời gian |
| Hình 5.5 | Bảng lịch sử cùng thông tin trang hiện tại và tổng số trang | Minh chứng phân trang |
| Hình 5.6 | Bảng danh sách cảnh báo trên Dashboard | Minh chứng hiển thị cảnh báo |
| Hình 5.7 | Trình duyệt gọi `GET /sensors` và nhận phản hồi thành công | Minh chứng API danh sách cảm biến |
| Hình 5.8 | Phản hồi JSON của API lịch sử có các trường phân trang | Minh chứng API lịch sử |
| Hình 5.9 | Phản hồi JSON của API `/alerts` | Minh chứng API cảnh báo |
| Hình 5.10 | Terminal của backend và Worker khi chạy kiểm thử tích hợp | Minh chứng bổ sung cho luồng xử lý dữ liệu, nếu đã kiểm thử |

### Yêu cầu đối với ảnh

- Ảnh phải được chụp từ hệ thống thực tế, không sử dụng ảnh minh họa thay cho kết quả kiểm thử.
- Ảnh API cần thể hiện URL, mã phản hồi hoặc nội dung JSON cần chứng minh.
- Ảnh lọc thời gian cần thể hiện khoảng thời gian đã nhập và kết quả sau khi lọc.
- Ảnh kiểm thử Worker chỉ được đưa vào báo cáo khi đã thực sự chạy và có kết quả.
- Nên lưu ảnh vào thư mục `docs/weekly-reports/images/` để quản lý minh chứng tập trung.

## 6. Khó khăn và hướng xử lý

### 6.1. Lỗi import component trong frontend

Trong quá trình chạy React, Vite từng báo lỗi không tìm thấy module `SensorHistory`.

Nguyên nhân là đường dẫn import chưa khớp với vị trí thực tế của file. Sau khi kiểm tra cấu trúc thư mục, đường dẫn đã được điều chỉnh thành:

`./services/SensorHistory.jsx`

### 6.2. Định dạng thời gian

Trường thời gian trong bộ lọc được nhập bằng giao diện `datetime-local`. Khi gửi yêu cầu đến backend, frontend chuyển thời gian sang định dạng ISO để backend .NET có thể phân tích.

Cần tiếp tục kiểm tra múi giờ, giá trị thời gian bắt đầu/kết thúc và trường hợp thời gian không hợp lệ để bảo đảm kết quả lọc chính xác.

### 6.3. Đồng bộ dữ liệu giữa backend và frontend

Frontend phụ thuộc vào cấu trúc JSON mà API trả về. Vì vậy, cần duy trì sự thống nhất giữa tên thuộc tính trong phản hồi backend và cách truy cập dữ liệu trong React.

## 7. Kế hoạch tuần 6

1. Hoàn thiện giao diện Dashboard và bố cục trên các kích thước màn hình.
2. Tiếp tục kiểm thử chức năng lọc thời gian và phân trang.
3. Hoàn thiện hiển thị trạng thái cảm biến và cảnh báo.
4. Kiểm tra luồng dữ liệu từ Simulator qua RabbitMQ, Worker và PostgreSQL.
5. Xử lý lỗi kết nối API, dữ liệu rỗng và các trường hợp ngoại lệ.
6. Chuẩn bị cơ chế cập nhật dữ liệu gần thời gian thực và nghiên cứu tích hợp SignalR theo kế hoạch dự án.
7. Cập nhật tài liệu kỹ thuật và báo cáo tiến độ.

## 8. Kết luận

Trong tuần 5, dự án đã có các API phục vụ truy vấn cảm biến, dữ liệu đo mới nhất, lịch sử dữ liệu và danh sách cảnh báo. Giao diện React Dashboard đã kết nối với backend ASP.NET Core, hiển thị 4 cảm biến, biểu đồ lịch sử, bảng dữ liệu và danh sách cảnh báo.

Các chức năng lọc thời gian, phân trang và tự cập nhật đã được tích hợp vào giao diện. Bước tiếp theo là kiểm thử chi tiết những chức năng này, xác nhận luồng xử lý dữ liệu qua RabbitMQ và Worker, đồng thời hoàn thiện ảnh minh chứng để phục vụ báo cáo dự án.

**Trạng thái tổng kết:** Đã triển khai các chức năng truy vấn và giao diện chính; một số kiểm thử tích hợp và kiểm thử biên cần được hoàn thành trước khi xác nhận toàn bộ hệ thống hoạt động chính xác.
