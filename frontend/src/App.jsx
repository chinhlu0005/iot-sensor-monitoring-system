
import { useCallback, useEffect, useState } from "react";
import "./App.css";
import SensorHistory from "./services/SensorHistory.jsx";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5228"
).replace(/\/+$/, "");

const REFRESH_INTERVAL = 7000;

function getList(result, keys = []) {
  if (Array.isArray(result)) {
    return result;
  }

  for (const key of keys) {
    if (Array.isArray(result?.[key])) {
      return result[key];
    }
  }

  return [];
}

function formatTime(value) {
  if (!value) return "Không có thời gian";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("vi-VN");
}

async function fetchJson(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`API trả về lỗi HTTP ${response.status}`);
  }

  return response.json();
}

function getSensorId(sensor) {
  return sensor?.id ?? sensor?.sensorId;
}

function getAlertStatus(alert) {
  if (alert.isResolved === true) {
    return "Đã xử lý";
  }

  if (alert.isResolved === false) {
    return "Chưa xử lý";
  }

  const status = String(
    alert.status ?? alert.state ?? ""
  ).toLowerCase();

  if (
    status.includes("resolved") ||
    status.includes("đã xử lý")
  ) {
    return "Đã xử lý";
  }

  if (
    status.includes("unresolved") ||
    status.includes("active") ||
    status.includes("chưa xử lý")
  ) {
    return "Chưa xử lý";
  }

  return "Đã ghi nhận";
}

function isAlertUnresolved(alert) {
  if (alert.isResolved === true) {
    return false;
  }

  if (alert.isResolved === false) {
    return true;
  }

  const status = String(
    alert.status ?? alert.state ?? ""
  ).toLowerCase();

  return (
    status.includes("unresolved") ||
    status.includes("active") ||
    status.includes("chưa xử lý")
  );
}

function App() {
  const [sensors, setSensors] = useState([]);
  const [readings, setReadings] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [alertTotalItems, setAlertTotalItems] = useState(0);
  const [alertFilter, setAlertFilter] = useState("all");
  const [alertPage, setAlertPage] = useState(1);
  const [alertTotalPages, setAlertTotalPages] = useState(1);
  const [unresolvedCount, setUnresolvedCount] = useState(0);
  const [resolvedCount, setResolvedCount] = useState(0);
  const [resolvingId, setResolvingId] = useState(null);
  const [selectedSensorId, setSelectedSensorId] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [alertsError, setAlertsError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // Tải danh sách cảm biến, số đo mới nhất và cảnh báo.
  const loadDashboard = useCallback(
    async (showLoading = false) => {
      if (showLoading) {
        setLoading(true);
      }

      try {
        // 1. Lấy danh sách cảm biến.
        const sensorResult = await fetchJson(
          `${API_BASE_URL}/sensors`
        );

        const sensorList = getList(sensorResult, [
          "items",
          "data",
          "sensors",
        ]);

        setSensors(sensorList);
        setError("");

        // 2. Lấy số đo mới nhất của từng cảm biến.
        const readingResults = await Promise.all(
          sensorList.map(async (sensor) => {
            const id = getSensorId(sensor);

            if (!id) {
              return null;
            }

            try {
              const reading = await fetchJson(
                `${API_BASE_URL}/sensors/${encodeURIComponent(
                  id
                )}/readings/latest`
              );

              return [String(id), reading];
            } catch (err) {
              return [
                String(id),
                { error: err.message },
              ];
            }
          })
        );

        const nextReadings = Object.fromEntries(
          readingResults.filter(Boolean)
        );

        setReadings(nextReadings);
        setLastUpdated(new Date());
      } catch (err) {
        setError(
          err.message || "Không thể kết nối Backend API."
        );
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }


    },
    []
  );

  // Tự làm mới dữ liệu mỗi 7 giây.
  useEffect(() => {
    loadDashboard(true);

    const timer = window.setInterval(() => {
      loadDashboard(false);
    }, REFRESH_INTERVAL);

    return () => window.clearInterval(timer);
  }, [loadDashboard]);

  // Tải cảnh báo theo bộ lọc và phân trang của Backend.
  const loadAlerts = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(alertPage),
        pageSize: "10",
      });

      if (alertFilter !== "all") {
        params.set("isResolved", alertFilter);
      }

      const result = await fetchJson(
        `${API_BASE_URL}/alerts?${params.toString()}`
      );

      const list = getList(result, ["data", "items", "alerts"]);
      setAlerts(list);
      setAlertTotalItems(
        Number(result?.totalItems ?? list.length) || 0
      );
      setAlertTotalPages(
        Math.max(1, Number(result?.totalPages) || 1)
      );
      setUnresolvedCount(Number(result?.unresolvedCount ?? 0));
      setResolvedCount(Number(result?.resolvedCount ?? 0));
      setAlertsError("");
    } catch (err) {
      setAlertsError(
        `${err.message}. Hãy kiểm tra endpoint GET /alerts.`
      );
    }
  }, [alertPage, alertFilter]);

  useEffect(() => {
    loadAlerts();
    const timer = window.setInterval(loadAlerts, REFRESH_INTERVAL);
    return () => window.clearInterval(timer);
  }, [loadAlerts]);

  const resolveAlert = async (alertId) => {
    if (!alertId || resolvingId !== null) return;

    try {
      setResolvingId(alertId);
      setAlertsError("");

      const response = await fetch(
        `${API_BASE_URL}/alerts/${encodeURIComponent(alertId)}/resolve`,
        { method: "PATCH" }
      );
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message ?? `API trả về lỗi HTTP ${response.status}`
        );
      }

      await loadAlerts();
    } catch (err) {
      setAlertsError(
        err.message || "Không thể cập nhật trạng thái cảnh báo."
      );
    } finally {
      setResolvingId(null);
    }
  };

  // Chọn cảm biến đầu tiên khi tải danh sách.
  useEffect(() => {
    if (sensors.length === 0) return;

    const selectedExists = sensors.some(
      (sensor) =>
        String(getSensorId(sensor)) ===
        String(selectedSensorId)
    );

    if (!selectedSensorId || !selectedExists) {
      setSelectedSensorId(
        String(getSensorId(sensors[0]))
      );
    }
  }, [sensors, selectedSensorId]);

  // Lấy cảm biến đang được chọn.
  const selectedSensor = sensors.find(
    (sensor) =>
      String(getSensorId(sensor)) ===
      String(selectedSensorId)
  );

  // Đếm cảnh báo chưa xử lý trong danh sách đang tải.
  // Chỉ dùng khi Backend thực sự trả về trạng thái.
  const unresolvedAlerts = alerts.filter(
    isAlertUnresolved
  ).length;

  return (
    <div className="dashboard">
      {/* Tiêu đề */}
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">
            IOT MONITORING SYSTEM
          </p>

          <h1>Sensor Dashboard</h1>

          <p className="subtitle">
            Giám sát thiết bị và dữ liệu cảm biến
          </p>

          <p className="refresh-note">
            {lastUpdated
              ? `Cập nhật gần nhất: ${lastUpdated.toLocaleTimeString(
                  "vi-VN"
                )} · Tự làm mới mỗi 7 giây`
              : "Đang kết nối Backend..."}
          </p>
        </div>

        <div className="connection-status">
          <span
            className={`status-dot ${
              error ? "offline" : ""
            }`}
          />

          {error ? "Kiểm tra kết nối" : "Backend API"}
        </div>
      </header>

      {/* Các thẻ thống kê */}
      <section className="summary-grid">
        <article className="summary-card">
          <span>Tổng số cảm biến</span>

          <strong>
            {loading ? "..." : sensors.length}
          </strong>

          <small>Thiết bị từ API</small>
        </article>

        <article className="summary-card">
          <span>Trạng thái kết nối</span>

          <strong
            className={
              error ? "text-error" : "text-success"
            }
          >
            {loading
              ? "Đang tải"
              : error
                ? "Lỗi"
                : "Đã phản hồi"}
          </strong>

          <small>ASP.NET Core</small>
        </article>

        <article className="summary-card">
          <span>Tổng số cảnh báo</span>

          <strong
            className={
              alertTotalItems > 0
                ? "text-error"
                : "text-success"
            }
          >
            {alertTotalItems}
          </strong>

          <small>
            Tổng bản ghi cảnh báo từ Backend API
          </small>
        </article>
      </section>

      {/* Lỗi kết nối cảm biến */}
      {error && (
        <div className="error-message">
          <strong>Không thể tải dữ liệu cảm biến</strong>
          <p>{error}</p>

          <button
            type="button"
            onClick={() => loadDashboard(true)}
          >
            Thử tải lại
          </button>
        </div>
      )}

      {/* Danh sách cảm biến */}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Danh sách cảm biến</h2>
            <p>Dữ liệu mới nhất từ Backend API</p>
          </div>

          <span className="count-badge">
            {sensors.length} thiết bị
          </span>
        </div>

        {loading && (
          <p className="message">
            Đang tải dữ liệu cảm biến...
          </p>
        )}

        {!loading && !error && sensors.length === 0 && (
          <p className="message">
            Chưa có cảm biến nào.
          </p>
        )}

        {sensors.length > 0 && (
          <div className="sensor-grid">
            {sensors.map((sensor, index) => {
              const id = getSensorId(sensor);
              const reading = readings[String(id)];

              const name =
                sensor.name ??
                sensor.sensorName ??
                sensor.type ??
                `Cảm biến ${index + 1}`;

              const isSelected =
                String(selectedSensorId) === String(id);

              return (
                <article
                  className={`sensor-card ${
                    isSelected ? "selected-sensor" : ""
                  }`}
                  key={id ?? index}
                >
                  <div className="sensor-icon">◉</div>

                  <div className="sensor-info">
                    <h3>{name}</h3>

                    <p>ID: {id ?? "—"}</p>

                    <div className="reading-value">
                      {reading === undefined
                        ? "Đang tải số đo..."
                        : reading.error
                          ? "Chưa lấy được số đo"
                          : `${reading.value ?? "—"} ${
                              sensor.unit ?? ""
                            }`}
                    </div>

                    {reading && !reading.error && (
                      <>
                        <p>
                          Thời gian:{" "}
                          {formatTime(reading.recordedAt)}
                        </p>

                        <span
                          className={
                            reading.isAlert
                              ? "sensor-label text-error"
                              : "sensor-label"
                          }
                        >
                          {reading.isAlert
                            ? "Cảnh báo"
                            : "Hoạt động bình thường"}
                        </span>
                      </>
                    )}

                    {reading?.error && (
                      <p className="text-error">
                        Lỗi đọc dữ liệu: {reading.error}
                      </p>
                    )}

                    <button
                      type="button"
                      className="select-sensor-button"
                      onClick={() =>
                        setSelectedSensorId(String(id))
                      }
                    >
                      {isSelected
                        ? "Đang xem lịch sử"
                        : "Xem lịch sử"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Lịch sử và biểu đồ của cảm biến được chọn */}
      {selectedSensor && (
        <SensorHistory
          key={selectedSensorId}
          sensor={selectedSensor}
        />
      )}

      {/* Danh sách cảnh báo */}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Danh sách cảnh báo</h2>
            <p>Các cảnh báo do Backend API trả về</p>
          </div>

          <span className="count-badge">
            {alertTotalItems} bản ghi
          </span>
        </div>

        <div className="alert-toolbar">
          <div className="alert-filter-buttons">
            <button
              type="button"
              className={alertFilter === "all" ? "secondary-button" : "filter-button"}
              onClick={() => {
                setAlertFilter("all");
                setAlertPage(1);
              }}
            >
              Tất cả
            </button>
            <button
              type="button"
              className={alertFilter === "false" ? "secondary-button" : "filter-button"}
              onClick={() => {
                setAlertFilter("false");
                setAlertPage(1);
              }}
            >
              Chưa xử lý ({unresolvedCount})
            </button>
            <button
              type="button"
              className={alertFilter === "true" ? "secondary-button" : "filter-button"}
              onClick={() => {
                setAlertFilter("true");
                setAlertPage(1);
              }}
            >
              Đã xử lý ({resolvedCount})
            </button>
          </div>
        </div>

        {alertsError && (
          <div className="error-message">
            <strong>Chưa tải được danh sách cảnh báo</strong>
            <p>{alertsError}</p>

            <button
              type="button"
              onClick={loadAlerts}
            >
              Tải lại cảnh báo
            </button>
          </div>
        )}

        {!alertsError && alerts.length === 0 && (
          <p className="message">
            API chưa trả về cảnh báo nào.
          </p>
        )}

        {alerts.length > 0 && (
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Cảm biến</th>
                  <th>Thông báo</th>
                  <th>Giá trị</th>
                  <th>Thời gian</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {alerts.map((alert, index) => {
                  const sensorId =
                    alert.sensorId ??
                    alert.sensor?.id ??
                    "";

                  const matchedSensor = sensors.find(
                    (item) =>
                      String(getSensorId(item)) ===
                      String(sensorId)
                  );

                  const message =
                    alert.message ??
                    alert.description ??
                    alert.alertMessage ??
                    alert.reason ??
                    "Giá trị vượt ngưỡng";

                  const status = getAlertStatus(alert);
                  const unresolved =
                    isAlertUnresolved(alert);

                  // Ưu tiên giá trị số do API trả về; nếu API chưa có trường này,
                  // trích giá trị và đơn vị từ thông báo cảnh báo (ví dụ: 1405.52 ppm).
                  const valueFromMessage = message.match(
                    /:\s*(-?\d+(?:[.,]\d+)?)\s*(ppm|%|°\s*C|deg(?:ree)?s?\s*C|C)/i
                  );
                  const parsedUnit = valueFromMessage?.[2]
                    ?.replace(/\s+/g, "")
                    .toUpperCase();
                  const displayUnit =
                    parsedUnit === "C" || parsedUnit === "°C" || parsedUnit?.startsWith("DEG")
                      ? "°C"
                      : parsedUnit;
                  const value =
                    alert.actualValue ??
                    alert.value ??
                    alert.readingValue ??
                    (valueFromMessage
                      ? `${valueFromMessage[1]} ${displayUnit}`
                      : null);

                  return (
                    <tr
                      key={
                        alert.alertId ??
                        alert.id ??
                        index
                      }
                    >
                      <td>
                        {matchedSensor?.name ??
                          alert.sensorName ??
                          sensorId ??
                          "—"}
                      </td>

                      <td>{message}</td>

                      <td>{value ?? "—"}</td>

                      <td>
                        {formatTime(
                          alert.createdAt ??
                          alert.triggeredAt ??
                          alert.recordedAt
                        )}
                      </td>

                      <td>
                        <span
                          className={
                            alert.isResolved === true
                              ? "text-success"
                              : unresolved
                                ? "text-error"
                                : ""
                          }
                        >
                          {status}
                        </span>
                        {alert.isResolved === true && alert.resolvedAt && (
                          <p className="message">
                            {formatTime(alert.resolvedAt)}
                          </p>
                        )}
                      </td>
                      <td>
                        {alert.isResolved === false ? (
                          <button
                            type="button"
                            className="resolve-alert-button"
                            disabled={
                              resolvingId !== null ||
                              !(alert.alertId ?? alert.id)
                            }
                            onClick={() =>
                              resolveAlert(alert.alertId ?? alert.id)
                            }
                          >
                            {resolvingId === (alert.alertId ?? alert.id)
                              ? "Đang xử lý..."
                              : "Đánh dấu đã xử lý"}
                          </button>
                        ) : alert.isResolved === true ? (
                          <span className="text-success">Hoàn tất</span>
                        ) : (
                          <span className="message">
                            API chưa cung cấp trạng thái xử lý
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {alerts.length > 0 && (
          <div className="pagination">
            <button
              type="button"
              className="secondary-button"
              disabled={alertPage <= 1}
              onClick={() => setAlertPage((current) => current - 1)}
            >
              Trang trước
            </button>
            <span>
              Trang {alertPage} / {alertTotalPages}
            </span>
            <button
              type="button"
              className="secondary-button"
              disabled={alertPage >= alertTotalPages}
              onClick={() => setAlertPage((current) => current + 1)}
            >
              Trang sau
            </button>
          </div>
        )}
      </section>

      <footer className="dashboard-footer">
        IoT Sensor Monitoring System · React + ASP.NET Core
      </footer>
    </div>
  );
}

export default App;
