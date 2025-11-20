import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Scatter,
  ComposedChart
} from 'recharts';
import './PredictionChart.css';

const PredictionChart = ({ realtimeHistory, predictHistory, anomalyHistory, currentValue, predictedValue, unit }) => {
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    if (!predictHistory || predictHistory.length === 0) return;

    // Gunakan predictHistory sebagai basis karena kita fokus ke LSTM prediction
    // Buat map untuk realtime data untuk lookup yang lebih cepat
    const realtimeMap = new Map();

    if (realtimeHistory && realtimeHistory.length > 0) {
      realtimeHistory.forEach(item => {
        const timestamp = new Date(item.timestamp).getTime();
        realtimeMap.set(timestamp, parseFloat(item.potential_mv));
      });
    }

    // Buat map untuk anomaly data
    const anomalyMap = new Map();
    if (anomalyHistory && anomalyHistory.length > 0) {
      anomalyHistory.forEach(item => {
        const timestamp = new Date(item.timestamp).getTime();
        anomalyMap.set(timestamp, {
          is_anomaly: item.is_anomaly,
          anomaly_reason: item.anomaly_reason,
          z_score_potential: item.z_score_potential,
          z_score_current: item.z_score_current
        });
      });
    }

    // Build chart data based on predict history
    const chartDataArray = [];

    predictHistory.forEach((item, index) => {
      // Timestamp untuk actual value (timestamp asli dari predict data)
      const actualTimestamp = new Date(item.timestamp);
      const actualTimeKey = actualTimestamp.getTime();

      // Timestamp untuk predicted value (t+1)
      let predictedTimestamp;
      if (index < predictHistory.length - 1) {
        predictedTimestamp = new Date(predictHistory[index + 1].timestamp);
      } else {
        const nextTime = new Date(item.timestamp);
        nextTime.setSeconds(nextTime.getSeconds() + 60);
        predictedTimestamp = nextTime;
      }
      const predictedTimeKey = predictedTimestamp.getTime();

      // Tambahkan data point untuk actual value (waktu T)
      let actualValueFromRealtime = realtimeMap.get(actualTimeKey);
      if (!actualValueFromRealtime && item.actual_mv) {
        actualValueFromRealtime = parseFloat(item.actual_mv);
      }

      if (actualValueFromRealtime) {
        const anomalyInfo = anomalyMap.get(actualTimeKey) || { is_anomaly: false };

        chartDataArray.push({
          timestamp: actualTimestamp,
          timeString: formatTime(actualTimestamp),
          actualValue: actualValueFromRealtime,
          anomalyValue: anomalyInfo.is_anomaly ? actualValueFromRealtime : null,
          is_anomaly: anomalyInfo.is_anomaly,
          anomaly_reason: anomalyInfo.anomaly_reason,
          z_score_potential: anomalyInfo.z_score_potential,
          z_score_current: anomalyInfo.z_score_current
        });
      }

      // Tambahkan data point untuk predicted value (waktu T+1)
      let actualValueAtT1 = realtimeMap.get(predictedTimeKey);
      const anomalyInfoT1 = anomalyMap.get(predictedTimeKey) || { is_anomaly: false };

      chartDataArray.push({
        timestamp: predictedTimestamp,
        timeString: formatTime(predictedTimestamp),
        actualValue: actualValueAtT1,
        predictedValue: parseFloat(item.predicted_mv),
        anomalyValue: anomalyInfoT1.is_anomaly ? actualValueAtT1 : null,
        is_anomaly: anomalyInfoT1.is_anomaly,
        anomaly_reason: anomalyInfoT1.anomaly_reason,
        z_score_potential: anomalyInfoT1.z_score_potential,
        z_score_current: anomalyInfoT1.z_score_current
      });
    });

    // Remove duplicates dan sort
    const uniqueData = Array.from(
      chartDataArray.reduce((map, item) => {
        const key = item.timestamp.getTime();
        if (!map.has(key)) {
          map.set(key, item);
        } else {
          // Merge data jika timestamp sama
          const existing = map.get(key);
          map.set(key, {
            ...existing,
            ...item,
            actualValue: item.actualValue || existing.actualValue,
            predictedValue: item.predictedValue || existing.predictedValue,
            anomalyValue: item.anomalyValue || existing.anomalyValue,
            is_anomaly: item.is_anomaly || existing.is_anomaly,
            anomaly_reason: item.anomaly_reason || existing.anomaly_reason,
            z_score_potential: item.z_score_potential !== undefined ? item.z_score_potential : existing.z_score_potential,
            z_score_current: item.z_score_current !== undefined ? item.z_score_current : existing.z_score_current
          });
        }
        return map;
      }, new Map()).values()
    ).sort((a, b) => a.timestamp - b.timestamp);

    setChartData(uniqueData);
  }, [realtimeHistory, predictHistory, anomalyHistory]);

  // Format timestamp untuk display
  const formatTime = (date) => {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  // Format timestamp untuk full display di tooltip
  const formatFullTime = (date) => {
    return new Date(date).toLocaleString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;

      return (
        <div className="custom-tooltip">
          <p className="tooltip-time">{formatFullTime(data.timestamp)}</p>

          {/* Anomaly Status */}
          {data.is_anomaly && (
            <div className="tooltip-anomaly-alert">
              <span className="anomaly-icon">⚠️</span>
              <span className="anomaly-text">ANOMALY DETECTED</span>
            </div>
          )}

          {data.actualValue !== undefined && (
            <p className="tooltip-actual">
              <span className="tooltip-label">Actual (t):</span>
              <span className="tooltip-value">{data.actualValue.toFixed(2)} {unit}</span>
            </p>
          )}
          {data.predictedValue !== undefined && (
            <p className="tooltip-predicted">
              <span className="tooltip-label">Predicted (t+1):</span>
              <span className="tooltip-value">{data.predictedValue.toFixed(2)} {unit}</span>
            </p>
          )}
          {data.actualValue !== undefined && data.predictedValue !== undefined && (
            <p className="tooltip-error">
              <span className="tooltip-label">Difference:</span>
              <span className="tooltip-value">
                {Math.abs(data.predictedValue - data.actualValue).toFixed(2)} {unit}
              </span>
            </p>
          )}

          {/* Anomaly Details */}
          {data.is_anomaly && (
            <>
              <p className="tooltip-anomaly-reason">
                <span className="tooltip-label">Reason:</span>
                <span className="tooltip-value anomaly-reason">{data.anomaly_reason}</span>
              </p>
              {data.z_score_potential !== null && data.z_score_potential !== undefined && (
                <p className="tooltip-zscore">
                  <span className="tooltip-label">Z-Score (Potential):</span>
                  <span className="tooltip-value">{data.z_score_potential.toFixed(2)}</span>
                </p>
              )}
              {data.z_score_current !== null && data.z_score_current !== undefined && (
                <p className="tooltip-zscore">
                  <span className="tooltip-label">Z-Score (Current):</span>
                  <span className="tooltip-value">{data.z_score_current.toFixed(2)}</span>
                </p>
              )}
            </>
          )}
        </div>
      );
    }
    return null;
  };

  // Custom legend
  const renderLegend = (props) => {
    const { payload } = props;

    return (
      <div className="custom-legend">
        {payload.map((entry, index) => (
          <div key={`legend-${index}`} className="legend-item">
            <div
              className="legend-color"
              style={{
                backgroundColor: entry.color,
                opacity: entry.dataKey === 'predictedValue' ? 0.8 : 1
              }}
            ></div>
            <span className="legend-text">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  };

  if (!predictHistory || predictHistory.length === 0) {
    return (
      <div className="prediction-chart-container">
        <div className="no-data">No prediction data available</div>
      </div>
    );
  }

  return (
    <div className="prediction-chart-container">
      <div className="chart-header">
        <h3 className="chart-title">LSTM Prediction & Anomaly Monitoring ({unit})</h3>
        <span className="chart-time-info">Last 1 Hour</span>
      </div>
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart
          data={chartData}
          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
          <XAxis
            dataKey="timeString"
            stroke="#666"
            style={{ fontSize: '12px' }}
            tick={{ fill: '#666' }}
          />
          <YAxis
            stroke="#666"
            style={{ fontSize: '12px' }}
            tick={{ fill: '#666' }}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            content={renderLegend}
            wrapperStyle={{ paddingTop: '20px' }}
          />
          <Line
            type="monotone"
            dataKey="actualValue"
            stroke="#2196F3"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5 }}
            name="Actual Value (t)"
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="predictedValue"
            stroke="#FF9800"
            strokeWidth={2.5}
            strokeDasharray="5 5"
            dot={false}
            activeDot={{ r: 5 }}
            name="Predicted Value (t+1)"
            connectNulls
          />
          <Scatter
            dataKey="anomalyValue"
            fill="#F44336"
            shape="circle"
            r={6}
            name="Anomaly Detected"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PredictionChart;
