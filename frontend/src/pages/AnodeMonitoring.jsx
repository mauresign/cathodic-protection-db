import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import PredictionChart from '../components/PredictionChart';
import AnomalySummaryCard from '../components/AnomalySummaryCard';
import NotificationBell from '../components/NotificationBell';
import './AnodeMonitoring.css';

const API_BASE_URL = 'http://localhost:5000/api';

const AnodeMonitoring = () => {
  const { anodeId } = useParams();
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Data dari API backend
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

  useEffect(() => {
    // Fetch data pertama kali
    fetchAnodeData();

    // Update data setiap 60 detik (1 menit) - sesuai dengan backend update interval
    const interval = setInterval(() => {
      fetchAnodeData();
    }, 60000);

    return () => clearInterval(interval);
  }, [anodeId]);

  const fetchAnodeData = async () => {
    try {
      // Fetch monitoring, anomaly, dan trend data secara parallel
      const [monitoringResponse, anomalyResponse, trendResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/anode/${anodeId}/monitoring?hours=1`),
        fetch(`${API_BASE_URL}/anode/${anodeId}/anomaly?hours=1`),
        fetch(`${API_BASE_URL}/anode/${anodeId}/trend`)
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

  const handleAnodeSelect = (id) => {
    navigate(`/monitoring/anode-${id}`);
    setShowDropdown(false);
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

  const getCategoryClass = (category) => {
    if (!category) return '';
    switch(category) {
      case 'normal': return 'category-normal';
      case 'underprotect': return 'category-underprotect';
      case 'overprotect': return 'category-overprotect';
      default: return '';
    }
  };

  if (loading && !monitoringData.potentialActual) {
    return (
      <div className="anode-monitoring">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading Anode {anodeId} data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="anode-monitoring">
      <header className="dashboard-header">
        <div className="header-left">
          <h1>Anode Monitoring - LSTM Prediction</h1>
          <div className="anode-dropdown">
            <button
              className="dropdown-toggle"
              onClick={() => setShowDropdown(!showDropdown)}
            >
              Anode {anodeId} ▼
            </button>
            {showDropdown && (
              <div className="dropdown-menu">
                {[1, 2, 3, 4].map((id) => (
                  <button
                    key={id}
                    className={`dropdown-item ${anodeId === id.toString() ? 'active' : ''}`}
                    onClick={() => handleAnodeSelect(id)}
                  >
                    Anode {id}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="header-actions">
          <NotificationBell anodeId={anodeId} />
          <button
            onClick={() => navigate(user?.role === 'admin' ? '/admin' : '/dashboard')}
            className="back-button"
          >
            Dashboard
          </button>
          <span>Welcome, {user?.username}</span>
          <button onClick={logout} className="logout-button">Logout</button>
        </div>
      </header>

      <div className="monitoring-content">
        {error && (
          <div className="error-banner">
            <span>⚠️ Error: {error}</span>
            <button onClick={fetchAnodeData}>Retry</button>
          </div>
        )}

        <div className="monitoring-header">
          <h2>Anode {anodeId} - LSTM Prediction Monitoring</h2>
          <div className="status-indicator normal">
            Active
          </div>
        </div>

        <div className="monitoring-cards">
          <div className="monitoring-card current-value">
            <div className="card-icon">📊</div>
            <div className="card-content">
              <div className="card-label">Current Value</div>
              <div className="card-value">
                {monitoringData.potentialActual ? monitoringData.potentialActual.toFixed(2) : 'N/A'} {monitoringData.potentialActual ? monitoringData.unit : ''}
              </div>
              <div className="card-timestamp">
                {formatTimestamp(monitoringData.timestamp)}
              </div>
            </div>
          </div>

          <div className="monitoring-card predicted-value">
            <div className="card-icon">🔮</div>
            <div className="card-content">
              <div className="card-label">LSTM Prediction</div>
              <div className="card-value">
                {monitoringData.potentialPredict ? monitoringData.potentialPredict.toFixed(2) : 'N/A'} {monitoringData.potentialPredict ? monitoringData.unit : ''}
              </div>
              <div className="card-timestamp">
                Predicted Value
              </div>
            </div>
          </div>

          <div className="monitoring-card trend">
            <div className="card-icon">📈</div>
            <div className="card-content">
              <div className="card-label">Trend Analysis</div>
              {monitoringData.trendData ? (
                <>
                  <div className={`trend-direction-badge ${getTrendClass(monitoringData.trendData.direction)}`}>
                    <span className="trend-icon-large">{getTrendIcon(monitoringData.trendData.direction)}</span>
                    <span className="trend-label-large">{getTrendLabel(monitoringData.trendData.direction)}</span>
                  </div>
                  <div className="trend-info-grid">
                    <div className="trend-info-item">
                      <span className="info-label">Category:</span>
                      <span className={`info-value category-${monitoringData.trendData.category}`}>
                        {monitoringData.trendData.category.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="card-value">N/A</div>
              )}
            </div>
          </div>

          <div className="monitoring-card xgboost">
            <div className="card-icon">🤖</div>
            <div className="card-content">
              <div className="card-label">XGBoost Prediction</div>
              <div className="card-value coming-soon">
                <span className="coming-soon-text">Coming Soon</span>
              </div>
              <div className="card-timestamp">
                Next Generation Model
              </div>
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
    </div>
  );
};

export default AnodeMonitoring;
