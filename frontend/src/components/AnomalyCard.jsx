import { useState, useEffect } from 'react';
import './AnomalyCard.css';

const API_BASE_URL = 'http://localhost:5000/api';

const AnomalyCard = ({ anodeId }) => {
  const [anomalyData, setAnomalyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch anomaly data pertama kali
    fetchAnomalyData();

    // Update data setiap 60 detik (1 menit)
    const interval = setInterval(() => {
      fetchAnomalyData();
    }, 60000);

    return () => clearInterval(interval);
  }, [anodeId]);

  const fetchAnomalyData = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/anode/${anodeId}/anomaly?hours=24`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setAnomalyData(data);
      setLoading(false);
      setError(null);
    } catch (err) {
      console.error('Error fetching anomaly data:', err);
      setError(err.message);
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      return new Date(timestamp).toLocaleString('id-ID', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (e) {
      return timestamp;
    }
  };

  const getStatusClass = (isAnomaly) => {
    return isAnomaly ? 'status-anomaly' : 'status-normal';
  };

  const getStatusIcon = (isAnomaly) => {
    return isAnomaly ? '⚠️' : '✓';
  };

  if (loading) {
    return (
      <div className="anomaly-card loading">
        <div className="loading-spinner"></div>
        <p>Loading anomaly data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="anomaly-card error">
        <span>⚠️ Error: {error}</span>
        <button onClick={fetchAnomalyData}>Retry</button>
      </div>
    );
  }

  if (!anomalyData || !anomalyData.latest) {
    return (
      <div className="anomaly-card no-data">
        <p>No anomaly data available</p>
      </div>
    );
  }

  const { latest, statistics } = anomalyData;

  return (
    <div className="anomaly-card">
      <div className="anomaly-header">
        <div className="anomaly-title">
          <h3>Anomaly Detection</h3>
          <span className="anomaly-subtitle">Z-Score Method</span>
        </div>
        <div className={`anomaly-status ${getStatusClass(latest.is_anomaly)}`}>
          <span className="status-icon">{getStatusIcon(latest.is_anomaly)}</span>
          <span className="status-text">
            {latest.is_anomaly ? 'ANOMALY' : 'NORMAL'}
          </span>
        </div>
      </div>

      <div className="anomaly-body">
        {/* Current Values */}
        <div className="anomaly-section">
          <h4>Current Values</h4>
          <div className="values-grid">
            <div className="value-item">
              <span className="value-label">Potential</span>
              <span className="value-number">{latest.potential_mv.toFixed(2)} mV</span>
            </div>
            <div className="value-item">
              <span className="value-label">Current</span>
              <span className="value-number">{latest.current_a.toFixed(3)} A</span>
            </div>
          </div>
        </div>

        {/* Z-Scores */}
        <div className="anomaly-section">
          <h4>Z-Score Analysis</h4>
          <div className="values-grid">
            <div className="value-item">
              <span className="value-label">Potential Z-Score</span>
              <span className={`value-number ${Math.abs(latest.z_score_potential || 0) > 3 ? 'warning' : ''}`}>
                {latest.z_score_potential ? latest.z_score_potential.toFixed(2) : 'N/A'}
              </span>
            </div>
            <div className="value-item">
              <span className="value-label">Current Z-Score</span>
              <span className={`value-number ${Math.abs(latest.z_score_current || 0) > 3 ? 'warning' : ''}`}>
                {latest.z_score_current ? latest.z_score_current.toFixed(2) : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Anomaly Reason */}
        {latest.is_anomaly && (
          <div className="anomaly-section anomaly-reason">
            <h4>Detection Reason</h4>
            <div className="reason-box">
              {latest.anomaly_reason}
            </div>
          </div>
        )}

        {/* Statistics (24 hours) */}
        <div className="anomaly-section">
          <h4>Statistics (24 Hours)</h4>
          <div className="statistics-grid">
            <div className="stat-item">
              <span className="stat-label">Total Records</span>
              <span className="stat-value">{statistics.total_records}</span>
            </div>
            <div className="stat-item anomaly-count">
              <span className="stat-label">Anomalies</span>
              <span className="stat-value">{statistics.anomaly_count}</span>
            </div>
            <div className="stat-item normal-count">
              <span className="stat-label">Normal</span>
              <span className="stat-value">{statistics.normal_count}</span>
            </div>
            <div className="stat-item rate">
              <span className="stat-label">Anomaly Rate</span>
              <span className="stat-value">{statistics.anomaly_rate}%</span>
            </div>
          </div>
        </div>

        {/* Timestamp */}
        <div className="anomaly-footer">
          <span className="timestamp-label">Last Update:</span>
          <span className="timestamp-value">{formatTimestamp(latest.timestamp)}</span>
        </div>
      </div>
    </div>
  );
};

export default AnomalyCard;
