
import { useCallback, useEffect, useState } from "react";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5228"
).replace(/\/+$/, "");

const PAGE_SIZE = 10;

function formatTime(value) {
  if (!value) return "-";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("vi-VN");
}

export default function Alerts({ sensors = [] }) {
  const [alerts, setAlerts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadAlerts = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });

      const response = await fetch(
        `${API_BASE_URL}/alerts?${params}`
      );

      if (!response.ok) {
        throw new Error(`API cảnh báo trả về HTTP ${response.status}`);
      }

      const result = await response.json();

      const list = Array.isArray(result)
        ? result
        : result?.data ?? result?.items ?? [];

      if (!Array.isArray(list)) {
        throw new Error("Dữ liệu cảnh báo không đúng định dạng.");
      }

      setAlerts(list);
      setTotalItems(result?.totalItems ?? list.length);
      setTotalPages(Math.max(1, Number(result?.totalPages) || 1));
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || "Không thể tải danh sách cảnh báo.");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadAlerts(true);

    const timer = window.setInterval(() => {
      loadAlerts(false);
    }, 7000);

    return () => window.clearInterval(timer);
  }, [loadAlerts]);

  const sensorNames = Object.fromEntries(
    sensors.map((sensor) => [
      String(sensor.id ?? sensor.sensorId),
      sensor.name ?? sensor.sensorName ?? "Cảm biến",
    ])
  );

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Danh sách cảnh báo</h2>
          <p>Các lần cảm biến ghi nhận giá trị vượt ngưỡng</p>
        </div>

        <span className="count-badge">
          {totalItems} cảnh báo
        </span>
      </div>

      {lastUpdated && (
        <p className="message">
          Cập nhật gần nhất: {formatTime(lastUpdated)}
          {" · "}Tự làm mới mỗi 7 giây
        </p>
      )}

      {error && (
        <div className="error-message">
          <strong>Không thể tải cảnh báo</strong>
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <p className="message">Đang tải danh sách cảnh báo...</p>
      ) : alerts.length === 0 ? (
        <p className="message">Chưa có cảnh báo nào.</p>
      ) : (
        <>
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Cảm biến</th>
                  <th>Nội dung cảnh báo</th>
                  <th>Giá trị</th>
                  <th>Thời gian</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>

              <tbody>
                {alerts.map((alert, index) => {
                  const sensorId = alert.sensorId;
                  const sensorName =
                    sensorNames[String(sensorId)] ??
                    alert.sensorName ??
                    (sensorId ? `Cảm biến ${sensorId}` : "Cảm biến");

                  const status =
                    alert.status ??
                    (alert.isResolved === true
                      ? "Đã xử lý"
                      : alert.isResolved === false
                        ? "Chưa xử lý"
                        : "Đã ghi nhận");

                  const value =
                    alert.actualValue ??
                    alert.value ??
                    alert.readingValue;

                  return (
                    <tr
                      key={alert.alertId ?? alert.id ?? index}
                    >
                      <td>{sensorName}</td>
                      <td>{alert.message ?? "Vượt ngưỡng cho phép"}</td>
                      <td>{value ?? "-"}</td>
                      <td>
                        {formatTime(
                          alert.recordedAt ??
                          alert.triggeredAt ??
                          alert.createdAt
                        )}
                      </td>
                      <td>
                        <span
                          className={
                            status === "Đã xử lý"
                              ? "text-success"
                              : "text-error"
                          }
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <button
              type="button"
              className="secondary-button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Trang trước
            </button>

            <span>
              Trang {page} / {totalPages}
            </span>

            <button
              type="button"
              className="secondary-button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Trang sau
            </button>
          </div>
        </>
      )}
    </section>
  );
}
