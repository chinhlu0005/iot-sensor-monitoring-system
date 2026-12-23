import { useCallback, useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "../SensorHistory.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5228"
).replace(/\/+$/, "");

const PAGE_SIZE = 10;
const REFRESH_INTERVAL = 7000;

function formatTime(value) {
  if (!value) return "-";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("vi-VN");
}

// Chuyển thời gian từ input datetime-local sang ISO UTC
function toISOString(value) {
  if (!value) return "";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? ""
    : date.toISOString();
}

export default function SensorHistory({ sensor }) {
  // Bộ lọc người dùng đang nhập
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  // Bộ lọc đã được áp dụng
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");

  const [page, setPage] = useState(1);
  const [history, setHistory] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [loading, setLoading] = useState(true);

  // Tách lỗi nhập bộ lọc và lỗi gọi API
  const [filterError, setFilterError] = useState("");
  const [apiError, setApiError] = useState("");

  const sensorId = sensor?.id ?? sensor?.sensorId;
  const sensorName =
    sensor?.name ?? sensor?.sensorName ?? "Cảm biến";
  const sensorUnit = sensor?.unit ?? "";

  const loadHistory = useCallback(
    async (showLoading = true, signal) => {
      if (!sensorId) {
        setHistory([]);
        setTotalItems(0);
        setTotalPages(1);
        setApiError("Không tìm thấy ID của cảm biến.");
        setLoading(false);
        return;
      }

      if (showLoading) {
        setLoading(true);
      }

      setApiError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          pageSize: String(PAGE_SIZE),
        });

        const fromISO = toISOString(appliedFrom);
        const toISO = toISOString(appliedTo);

        if (fromISO) {
          params.set("from", fromISO);
        }

        if (toISO) {
          params.set("to", toISO);
        }

        const url =
          `${API_BASE_URL}/sensors/` +
          `${encodeURIComponent(sensorId)}/readings?${params.toString()}`;

        const response = await fetch(url, { signal });

        if (!response.ok) {
          throw new Error(
            `API lịch sử trả về HTTP ${response.status}.`
          );
        }

        const result = await response.json();

        // Hỗ trợ API trả về mảng hoặc object phân trang
        const list = Array.isArray(result)
          ? result
          : result?.data ?? result?.items ?? [];

        if (!Array.isArray(list)) {
          throw new Error(
            "Dữ liệu lịch sử không đúng định dạng."
          );
        }

        setHistory(list);
        setTotalItems(
          Number(result?.totalItems ?? list.length)
        );
        setTotalPages(
          Math.max(1, Number(result?.totalPages) || 1)
        );
      } catch (err) {
        if (err.name === "AbortError") {
          return;
        }

        setApiError(
          err.message || "Không thể tải lịch sử dữ liệu."
        );
      } finally {
        if (showLoading && !signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [sensorId, page, appliedFrom, appliedTo]
  );

  // Tải lịch sử khi đổi cảm biến, trang hoặc bộ lọc.
  // Tự cập nhật dữ liệu mỗi 7 giây.
  useEffect(() => {
    const controller = new AbortController();

    loadHistory(true, controller.signal);

    const timer = window.setInterval(() => {
      loadHistory(false, controller.signal);
    }, REFRESH_INTERVAL);

    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, [loadHistory]);

  // Kiểm tra thời gian trước khi gửi yêu cầu lên API
  function applyFilter(event) {
    event.preventDefault();

    setFilterError("");

    if (!from && !to) {
      setAppliedFrom("");
      setAppliedTo("");
      setPage(1);
      return;
    }

    const startTime = from ? new Date(from).getTime() : null;
    const endTime = to ? new Date(to).getTime() : null;

    if (
      (from && !Number.isFinite(startTime)) ||
      (to && !Number.isFinite(endTime))
    ) {
      setFilterError("Vui lòng nhập thời gian hợp lệ.");
      return;
    }

    if (
      from &&
      to &&
      startTime > endTime
    ) {
      setFilterError(
        "Thời gian bắt đầu phải nhỏ hơn hoặc bằng thời gian kết thúc."
      );
      return;
    }

    // Chỉ áp dụng bộ lọc khi thời gian hợp lệ
    setPage(1);
    setAppliedFrom(from);
    setAppliedTo(to);
  }

  // Xóa bộ lọc và tải lại toàn bộ lịch sử
  function clearFilter() {
    setFrom("");
    setTo("");
    setAppliedFrom("");
    setAppliedTo("");
    setPage(1);
    setFilterError("");
    setApiError("");
  }

  // Không hiển thị dữ liệu cũ khi bộ lọc không hợp lệ
  const hasFilterError = Boolean(filterError);

  // Đưa dữ liệu theo thứ tự thời gian tăng dần lên biểu đồ
  const chartData = [...history]
    .reverse()
    .map((item) => ({
      time: item.recordedAt,
      value: Number(item.value),
    }))
    .filter(
      (item) =>
        item.time && Number.isFinite(item.value)
    );

  return (
    <section className="panel history-panel">
      <div className="panel-heading">
        <div>
          <h2>Lịch sử dữ liệu: {sensorName}</h2>
          <p>Biểu đồ và dữ liệu lịch sử từ Backend API</p>
        </div>

        <span className="count-badge">
          {hasFilterError ? 0 : totalItems} bản ghi
        </span>
      </div>

      <form
        className="history-filters"
        onSubmit={applyFilter}
      >
        <label>
          Từ thời gian
          <input
            type="datetime-local"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setFilterError("");
            }}
          />
        </label>

        <label>
          Đến thời gian
          <input
            type="datetime-local"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setFilterError("");
            }}
          />
        </label>

        <button type="submit">
          Lọc dữ liệu
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={clearFilter}
        >
          Xóa bộ lọc
        </button>
      </form>

      {/* Lỗi nhập thời gian */}
      {filterError && (
        <div className="error-message">
          <strong>Không thể lọc dữ liệu</strong>
          <p>{filterError}</p>
        </div>
      )}

      {/* Lỗi gọi Backend API */}
      {!filterError && apiError && (
        <div className="error-message">
          <strong>Không thể tải lịch sử</strong>
          <p>{apiError}</p>
        </div>
      )}

      {/* Khi bộ lọc sai, ẩn biểu đồ và bảng dữ liệu cũ */}
      {hasFilterError ? (
        <p className="message">
          Vui lòng điều chỉnh khoảng thời gian rồi nhấn
          "Lọc dữ liệu" để xem lịch sử.
        </p>
      ) : loading ? (
        <p className="message">
          Đang tải lịch sử...
        </p>
      ) : apiError ? (
        <p className="message">
          Không thể hiển thị dữ liệu do lỗi kết nối API.
        </p>
      ) : history.length === 0 ? (
        <p className="message">
          Không có dữ liệu trong khoảng thời gian này.
        </p>
      ) : (
        <>
          <div className="chart-container history-chart">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  dataKey="time"
                  tickFormatter={(value) =>
                    new Date(value).toLocaleTimeString(
                      "vi-VN",
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                      }
                    )
                  }
                  minTickGap={25}
                />

                <YAxis />

                <Tooltip
                  labelFormatter={(value) =>
                    formatTime(value)
                  }
                  formatter={(value) => [
                    `${value} ${sensorUnit}`.trim(),
                    "Giá trị",
                  ]}
                />

                <Line
                  type="monotone"
                  dataKey="value"
                  name="Giá trị"
                  stroke="#2563eb"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Giá trị</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item, index) => (
                  <tr
                    key={
                      item.readingId ??
                      `${item.recordedAt}-${index}`
                    }
                  >
                    <td>{formatTime(item.recordedAt)}</td>

                    <td>
                      {item.value} {sensorUnit}
                    </td>

                    <td>
                      <span
                        className={
                          item.isAlert
                            ? "text-error"
                            : "text-success"
                        }
                      >
                        {item.isAlert
                          ? "Cảnh báo"
                          : "Bình thường"}
                      </span>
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
              disabled={page <= 1 || loading}
              onClick={() =>
                setPage((current) =>
                  Math.max(1, current - 1)
                )
              }
            >
              Trang trước
            </button>

            <span>
              Trang {page} / {totalPages}
            </span>

            <button
              type="button"
              className="secondary-button"
              disabled={
                page >= totalPages || loading
              }
              onClick={() =>
                setPage((current) =>
                  Math.min(totalPages, current + 1)
                )
              }
            >
              Trang sau
            </button>
          </div>
        </>
      )}

      <p className="history-refresh-note">
        <span className="status-dot" />
        Tự động cập nhật mỗi 7 giây
      </p>
    </section>
  );
}
