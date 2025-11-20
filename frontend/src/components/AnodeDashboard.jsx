import { useState, useEffect } from 'react';
import PredictionChart from './PredictionChart';
import AnomalySummaryCard from './AnomalySummaryCard';
import NotificationBell from './NotificationBell';
import './AnodeDashboard.css';

const API_BASE_URL = 'http://localhost:5000/api';

const AnodeDashboard = ({ anodeId }) => {
  const [monitoringData, setMonitoringData] = useState({
    potentialActual: 0,
    potentialPredict: 0,
    timestamp: '',
    unit: 'mV',
    realtimeHistory: [],
    predictHistory: [],
    anomalyHistory: [],
    trendData: null
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch data untuk anode tertentu
    fetchAnodeData(anodeId);

    // Update data setiap 60 detik (1 menit) - sesuai dengan backend update interval
    const interval = setInterval(() => {
      fetchAnodeData(anodeId);
    }, 60000);

    return () => clearInterval(interval);
  }, [anodeId]);

  const fetchAnodeData = async (id) => {
    try {
      // Fetch monitoring, anomaly, dan trend data secara parallel
      const [monitoringResponse, anomalyResponse, trendResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/anode/${id}/monitoring?hours=1`),
        fetch(`${API_BASE_URL}/anode/${id}/anomaly?hours=1`),
        fetch(`${API_BASE_URL}/anode/${id}/trend`)
      ]);

      if (!monitoringResponse.ok || !anomalyResponse.ok || !trendResponse.ok) {
        throw new Error(`HTTP error! status: ${monitoringResponse.status}`);
      }

      const monitoringDataResult = await monitoringResponse.json();
      const anomalyDataResult = await anomalyResponse.json();
      const trendDataResult = await trendResponse.json();

      setMonitoringData({
        potentialActual: monitoringDataResult.current_value || 0,
        potentialPredict: monitoringDataResult.predicted_value || 0,
        timestamp: monitoringDataResult.timestamp,
        unit: 'mV',
        realtimeHistory: monitoringDataResult.realtime_history || [],
        predictHistory: monitoringDataResult.predict_history || [],
        anomalyHistory: anomalyDataResult.history || [],
        trendData: trendDataResult.trend || null
      });

      setLoading(false);
      setError(null);
    } catch (err) {
      console.error('Error fetching anode data:', err);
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

  const getTrendIcon = (direction) => {
    if (!direction) return '—';
    switch(direction) {
      case 'increasing': return '↗';
      case 'decreasing': return '↘';
      case 'stable': return '→';
      default: return '—';
    }
  };

  const getTrendClass = (direction) => {
    if (!direction) return '';
    switch(direction) {
      case 'increasing': return 'trend-increasing';
      case 'decreasing': return 'trend-decreasing';
      case 'stable': return 'trend-stable';
      default: return '';
    }
  };

  const getTrendLabel = (direction) => {
    if (!direction) return 'Unknown';
    switch(direction) {
      case 'increasing': return 'Increasing';
      case 'decreasing': return 'Decreasing';
      case 'stable': return 'Stable';
      default: return 'Unknown';
    }
  };

  if (loading && !monitoringData.potentialActual) {
    return (
      <div className="anode-dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading Anode {anodeId} data...</p>
      </div>
    );
  }

  return (
    <div className="anode-dashboard-content">
      {error && (
        <div className="error-banner">
          <span>⚠️ Error: {error}</span>
          <button onClick={() => fetchAnodeData(anodeId)}>Retry</button>
        </div>
      )}

      <div className="dashboard-title">
        <h2>Anode {anodeId} - LSTM Prediction Dashboard</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <NotificationBell anodeId={anodeId} />
          <div className="status-badge normal">
            <span className="status-dot"></span>
            Active
          </div>
        </div>
      </div>

      {/* Real-time Monitoring Cards */}
      <div className="monitoring-grid">
        <div className="metric-card current-value">
          {/* <div className="metric-icon">📊</div> */}
          <div className="metric-info">
            <div className="metric-label">Current Potential</div>
            <div className="metric-value">
              {monitoringData.potentialActual.toFixed(2)} <span className="unit">{monitoringData.unit}</span>
            </div>
            <div className="metric-status">{formatTimestamp(monitoringData.timestamp)}</div>
          </div>
        </div>

        <div className="metric-card predicted-value">
          {/* <div className="metric-icon">🔮</div> */}
          <div className="metric-info">
            <div className="metric-label">LSTM Predicted Value</div>
            <div className="metric-value">
              {monitoringData.potentialPredict ? monitoringData.potentialPredict.toFixed(2) : 'N/A'} <span className="unit">{monitoringData.potentialPredict ? monitoringData.unit : ''}</span>
            </div>
            <div className="metric-status">LSTM Prediction</div>
          </div>
        </div>


         <div className="metric-card xgboost-prediction">
          {/* <div className="metric-icon">🤖</div> */}
          <div className="metric-info">
            <div className="metric-label">XGBoost Prediction</div>
            <div className="metric-value coming-soon">
              <span className="coming-soon-text">Coming Soon</span>
            </div>  
            <div className="metric-status">Next Generation Model</div>
          </div>
        </div>


        <div className="metric-card trend-analysis">
          {/* <div className="metric-icon">📈</div> */}
          <div className="metric-info">
            <div className="metric-label">Trend Analysis</div>
            {monitoringData.trendData ? (
              <>
                <div className={`trend-direction-badge ${getTrendClass(monitoringData.trendData.direction)}`}>
                  <span className="trend-icon-large">{getTrendIcon(monitoringData.trendData.direction)}</span>
                  <span className="trend-label-large">{getTrendLabel(monitoringData.trendData.direction)}</span>
                </div>
                <div className="trend-details">
                  <div className="trend-detail-item">
                    <span className="detail-label">Category:</span>
                    <span className={`detail-value category-${monitoringData.trendData.category}`}>
                      {monitoringData.trendData.category.toUpperCase()}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="metric-value">N/A</div>
            )}
          </div>
        </div>

       
      </div>

      {/* Prediction Chart with Anomaly Detection */}
      {monitoringData.realtimeHistory && monitoringData.realtimeHistory.length > 0 && (
        <PredictionChart
          realtimeHistory={monitoringData.realtimeHistory}
          predictHistory={monitoringData.predictHistory}
          anomalyHistory={monitoringData.anomalyHistory}
          currentValue={monitoringData.potentialActual}
          predictedValue={monitoringData.potentialPredict}
          unit={monitoringData.unit}
        />
      )}

      {/* Anomaly Summary Card */}
      <AnomalySummaryCard anomalyHistory={monitoringData.anomalyHistory} />
    </div>
  );
};

export default AnodeDashboard;
