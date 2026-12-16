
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

  return alert.status ?? alert.state ?? "Đã ghi nhận";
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

      // 3. Lấy danh sách cảnh báo.
      try {
        const alertResult = await fetchJson(
          `${API_BASE_URL}/alerts`
        );

        const alertList = getList(alertResult, [
          "data",
          "items",
          "alerts",
        ]);

        setAlerts(alertList);
        setAlertsError("");
      } catch (err) {
        setAlertsError(
          `${err.message}. Hãy kiểm tra endpoint GET /alerts.`
        );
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

  // Đếm số cảnh báo chưa xử lý.
  const alertCount = alerts.filter(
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
          <span>Cảnh báo cần chú ý</span>

          <strong
            className={
              alertCount > 0
                ? "text-error"
                : "text-success"
            }
          >
            {alertCount}
          </strong>

          <small>Cảnh báo chưa xử lý</small>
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
            {alerts.length} bản ghi
          </span>
        </div>

        {alertsError && (
          <div className="error-message">
            <strong>Chưa tải được danh sách cảnh báo</strong>
            <p>{alertsError}</p>

            <button
              type="button"
              onClick={() => loadDashboard(false)}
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

                  const value =
                    alert.actualValue ??
                    alert.value ??
                    alert.readingValue;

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
                            unresolved
                              ? "text-error"
                              : "text-success"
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
        )}
      </section>

      <footer className="dashboard-footer">
        IoT Sensor Monitoring System · React + ASP.NET Core
      </footer>
    </div>
  );
}

export default App;
