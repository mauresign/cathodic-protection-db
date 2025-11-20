import './AnomalySummaryCard.css';

const AnomalySummaryCard = ({ anomalyHistory }) => {
  if (!anomalyHistory || anomalyHistory.length === 0) {
    return (
      <div className="anomaly-summary-card">
        <div className="anomaly-summary-header">
          <div className="header-left-section">
            <h4>Anomaly Detection Summary</h4>
            <span className="time-range-badge">Last 1 Hour</span>
          </div>
        </div>
        <div className="no-anomaly-data">
          <p>No anomaly data available</p>
        </div>
      </div>
    );
  }

  // Get latest anomaly status
  const latestData = anomalyHistory[0]; // Data sudah diurutkan DESC dari API

  // Calculate statistics
  const totalRecords = anomalyHistory.length;
  const anomalyRecords = anomalyHistory.filter(item => item.is_anomaly);
  const anomalyCount = anomalyRecords.length;
  const normalCount = totalRecords - anomalyCount;
  const anomalyRate = totalRecords > 0 ? ((anomalyCount / totalRecords) * 100).toFixed(1) : 0;

  // Get latest anomaly (if exists)
  const latestAnomaly = anomalyRecords.length > 0 ? anomalyRecords[0] : null;

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      return new Date(timestamp).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return timestamp;
    }
  };

  return (
    <div className="anomaly-summary-card">
      <div className="anomaly-summary-header">
        <div className="header-left-section">
          <h4>Anomaly Detection Summary</h4>
          <span className="time-range-badge">Last 1 Hour</span>
        </div>
        <div className={`status-badge-summary ${latestData.is_anomaly ? 'anomaly' : 'normal'}`}>
          <span className="status-dot"></span>
          {latestData.is_anomaly ? 'ANOMALY' : 'NORMAL'}
        </div>
      </div>

      <div className="anomaly-summary-content">
        {/* Statistics Grid */}
        <div className="stats-row">
          {/* <div className="stat-box total">
            <div className="stat-icon">📊</div>
            <div className="stat-info">
              <span className="stat-label">Total Records</span>
              <span className="stat-value">{totalRecords}</span>
            </div>
          </div> */}

          <div className="stat-box anomaly">
            <div className="stat-icon">⚠️</div>
            <div className="stat-info">
              <span className="stat-label">Anomalies</span>
              <span className="stat-value">{anomalyCount}</span>
            </div>
          </div>

          {/* <div className="stat-box normal">
            <div className="stat-icon">✓</div>
            <div className="stat-info">
              <span className="stat-label">Normal</span>
              <span className="stat-value">{normalCount}</span>
            </div>
          </div> */}

          {/* <div className="stat-box rate">
            <div className="stat-icon">📈</div>
            <div className="stat-info">
              <span className="stat-label">Anomaly Rate</span>
              <span className="stat-value">{anomalyRate}%</span>
            </div>
          </div> */}
        </div>

        {/* Latest Status */}
        <div className="latest-status">
          <div className="status-header">
            <span className="status-label">Latest Status:</span>
            <span className="status-time">{formatTimestamp(latestData.timestamp)}</span>
          </div>
          <div className="status-values">
            <div className="value-item">
              <span className="label">Potential:</span>
              <span className="value">{latestData.potential_mv.toFixed(2)} mV</span>
            </div>
            <div className="value-item">
              <span className="label">Current:</span>
              <span className="value">{latestData.current_a.toFixed(3)} A</span>
            </div>
          </div>
        </div>

        {/* Latest Anomaly Info */}
        {latestAnomaly && (
          <div className="latest-anomaly">
            <div className="anomaly-alert-banner">
              <span className="alert-icon">⚠️</span>
              <span className="alert-text">Latest Anomaly Detected</span>
            </div>
            <div className="anomaly-details">
              <div className="detail-row">
                <span className="detail-label">Time:</span>
                <span className="detail-value">{formatTimestamp(latestAnomaly.timestamp)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Reason:</span>
                <span className="detail-value reason">{latestAnomaly.anomaly_reason}</span>
              </div>
              {latestAnomaly.z_score_potential !== null && latestAnomaly.z_score_potential !== undefined && (
                <div className="detail-row">
                  <span className="detail-label">Z-Score (Potential):</span>
                  <span className="detail-value zscore">{latestAnomaly.z_score_potential.toFixed(2)}</span>
                </div>
              )}
              {latestAnomaly.z_score_current !== null && latestAnomaly.z_score_current !== undefined && (
                <div className="detail-row">
                  <span className="detail-label">Z-Score (Current):</span>
                  <span className="detail-value zscore">{latestAnomaly.z_score_current.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnomalySummaryCard;
