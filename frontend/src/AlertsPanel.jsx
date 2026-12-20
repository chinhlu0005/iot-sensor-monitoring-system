```jsx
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
  const [unresolvedCount, setUnresolvedCount] = useState(0);
  const [resolvedCount, setResolvedCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resolvingId, setResolvingId] = useState(null);

  const loadAlerts = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);

    try {
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });

      if (filter !== "all") {
        params.set("isResolved", filter);
      }

      const response = await fetch(
        `${API_BASE_URL}/alerts?${params}`
      );

      if (!response.ok) {
        throw new Error(
          `API cảnh báo trả về HTTP ${response.status}`
        );
      }

      const result = await response.json();

      const list = Array.isArray(result)
        ? result
        : result?.data ?? result?.items ?? [];

      if (!Array.isArray(list)) {
        throw new Error("Dữ liệu cảnh báo không hợp lệ.");
      }

      setAlerts(list);
      setTotalItems(Number(result?.totalItems ?? list.length));
      setTotalPages(
        Math.max(1, Number(result?.totalPages) || 1)
      );
      setUnresolvedCount(Number(result?.unresolvedCount ?? 0));
      setResolvedCount(Number(result?.resolvedCount ?? 0));
    } catch (err) {
      setError(
        err.message || "Không thể tải danh sách cảnh báo."
      );
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => {
    loadAlerts(true);

    const timer = window.setInterval(() => {
      loadAlerts(false);
    }, 7000);

    return () => window.clearInterval(timer);
  }, [loadAlerts]);

  const getSensorName = (alert) => {
    const sensorId = alert.sensorId ?? alert.SensorId;

    const sensor = sensors.find(
      (item) =>
        String(item.id ?? item.sensorId).toLowerCase() ===
        String(sensorId ?? "").toLowerCase()
    );

    return (
      sensor?.name ??
      sensor?.sensorName ??
      alert.sensorName ??
      (sensorId ? `Cảm biến ${sensorId}` : "Không xác định")
    );
  };

  const resolveAlert = async (alertId) => {
    if (!alertId || resolvingId) return;

    try {
      setResolvingId(alertId);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/alerts/${alertId}/resolve`,
        { method: "PATCH" }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message ||
          `Không thể xử lý cảnh báo (HTTP ${response.status}).`
        );
      }

      await loadAlerts(true);
    } catch (err) {
      setError(
        err.message || "Không thể cập nhật trạng thái cảnh báo."
      );
    } finally {
      setResolvingId(null);
    }
  };

  const changeFilter = (nextFilter) => {
    setPage(1);
    setFilter(nextFilter);
  };

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Quản lý cảnh báo</h2>
          <p>Theo dõi và xử lý cảnh báo từ cảm biến IoT</p>
        </div>

        <span className="count-badge">
          {totalItems} cảnh báo
        </span>
      </div>

      <div className="alert-summary">
        <button
          type="button"
          className={
            filter === "all"
              ? "secondary-button"
              : "filter-button"
          }
          onClick={() => changeFilter("all")}
        >
          Tất cả ({unresolvedCount + resolvedCount})
        </button>

        <button
          type="button"
          className={
            filter === "false"
              ? "secondary-button"
              : "filter-button"
          }
          onClick={() => changeFilter("false")}
        >
          Chưa xử lý ({unresolvedCount})
        </button>

        <button
          type="button"
          className={
            filter === "true"
              ? "secondary-button"
              : "filter-button"
          }
          onClick={() => changeFilter("true")}
        >
          Đã xử lý ({resolvedCount})
        </button>
      </div>

      <p className="message">
        Danh sách tự cập nhật mỗi 7 giây.
      </p>

      {error && (
        <div className="error-message">
          <strong>Có lỗi xảy ra</strong>
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <p className="message">Đang tải cảnh báo...</p>
      ) : alerts.length === 0 ? (
        <p className="message">
          Không có cảnh báo trong danh mục này.
        </p>
      ) : (
        <>
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Cảm biến</th>
                  <th>Nội dung cảnh báo</th>
                  <th>Thời gian</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {alerts.map((alert, index) => {
                  const alertId = alert.alertId ?? alert.id;
                  const isResolved =
                    alert.isResolved ??
                    alert.IsResolved ??
                    false;

                  return (
                    <tr key={alertId ?? index}>
                      <td>{getSensorName(alert)}</td>

                      <td className="text-error">
                        {alert.message ??
                          alert.Message ??
                          "Vượt ngưỡng cho phép"}
                      </td>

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
                            isResolved
                              ? "text-success"
                              : "text-error"
                          }
                        >
                          {isResolved
                            ? "Đã xử lý"
                            : "Chưa xử lý"}
                        </span>

                        {isResolved && alert.resolvedAt && (
                          <p className="message">
                            {formatTime(alert.resolvedAt)}
                          </p>
                        )}
                      </td>

                      <td>
                        {isResolved ? (
                          <span className="text-success">
                            Hoàn tất
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="secondary-button"
                            disabled={
                              resolvingId !== null || !alertId
                            }
                            onClick={() => resolveAlert(alertId)}
                          >
                            {resolvingId === alertId
                              ? "Đang xử lý..."
                              : "Đánh dấu đã xử lý"}
                          </button>
                        )}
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
```