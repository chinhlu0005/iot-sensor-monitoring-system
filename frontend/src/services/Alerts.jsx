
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

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAlerts = useCallback(async () => {
    setLoading(true);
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

    const timer = window.setInterval(loadAlerts, 7000);

    return () => window.clearInterval(timer);
  }, [loadAlerts]);

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Danh sách cảnh báo</h2>
          <p>Các giá trị cảm biến vượt ngưỡng cho phép</p>
        </div>

        <span className="count-badge">
          {totalItems} cảnh báo
        </span>
      </div>

      {loading && <p className="message">Đang tải cảnh báo...</p>}

      {error && (
        <div className="error-message">
          <strong>Không thể tải cảnh báo</strong>
          <p>{error}</p>
          <button type="button" onClick={loadAlerts}>
            Thử lại
          </button>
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
                  <th>Trạng thái</th>
                </tr>
              </thead>

              <tbody>
                {alerts.map((alert, index) => {
                  const message = alert.message ?? "";
                  const valueMatch = message.match(
                    /([-+]?\d+(?:\.\d+)?)\s*(ppm|°?C|%)?/i
                  );

                  const value = valueMatch
                    ? `${valueMatch[1]} ${valueMatch[2] ?? ""}`.trim()
                    : "-";

                  return (
                    <tr key={alert.alertId ?? index}>
                      <td>
                        {message.split(":")[0] || alert.sensorId || "-"}
                      </td>

                      <td>{message || "Vượt ngưỡng cho phép"}</td>

                      <td>{value}</td>

                      <td>{formatTime(alert.recordedAt)}</td>

                      <td>
                        <span className="text-error">
                          Cảnh báo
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
