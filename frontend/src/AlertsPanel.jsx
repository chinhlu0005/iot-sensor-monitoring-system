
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

export default function AlertsPanel({ sensors = [] }) {
  const [alerts, setAlerts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAlerts = useCallback(async () => {
    try {
      setError("");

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
        throw new Error("Dữ liệu cảnh báo không hợp lệ.");
      }

      setAlerts(list);
      setTotalItems(result?.totalItems ?? list.length);
      setTotalPages(Math.max(1, Number(result?.totalPages) || 1));
    } catch (err) {
      setError(err.message || "Không thể tải danh sách cảnh báo.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadAlerts();

    const timer = window.setInterval(() => {
      loadAlerts();
    }, 7000);

    return () => window.clearInterval(timer);
  }, [loadAlerts]);

  function getSensorName(alert) {
    const sensorId = alert.sensorId ?? alert.SensorId;

    const sensor = sensors.find(
      (item) =>
        String(item.id ?? item.sensorId).toLowerCase() ===
        String(sensorId ?? "").toLowerCase()
    );

    return (
      sensor?.name ??
      alert.sensorName ??
      sensorId ??
      "Không xác định"
    );
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Danh sách cảnh báo</h2>
          <p>Các cảnh báo được lấy từ Backend API</p>
        </div>

        <span className="count-badge">
          {totalItems} cảnh báo
        </span>
      </div>

      {loading && (
        <p className="message">Đang tải cảnh báo...</p>
      )}

      {error && (
        <div className="error-message">
          <strong>Không thể tải cảnh báo</strong>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && alerts.length === 0 && (
        <p className="message">Chưa có cảnh báo nào.</p>
      )}

      {!error && alerts.length > 0 && (
        <>
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Cảm biến</th>
                  <th>Nội dung cảnh báo</th>
                  <th>Giá trị</th>
                  <th>Thời gian</th>
                </tr>
              </thead>

              <tbody>
                {alerts.map((alert, index) => (
                  <tr
                    key={
                      alert.alertId ??
                      alert.id ??
                      `${alert.sensorId}-${alert.recordedAt}-${index}`
                    }
                  >
                    <td>{getSensorName(alert)}</td>

                    <td className="text-error">
                      {alert.message ?? alert.Message ?? "Có cảnh báo"}
                    </td>

                    <td>
                      {alert.actualValue ??
                        alert.value ??
                        alert.readingValue ??
                        "-"}
                    </td>

                    <td>
                      {formatTime(
                        alert.recordedAt ??
                        alert.triggeredAt ??
                        alert.createdAt
                      )}
                    </td>
                  </tr>
                ))}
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

          <p className="message">
            Danh sách tự cập nhật mỗi 7 giây.
          </p>
        </>
      )}
    </section>
  );
}
