import { useState, useEffect, useRef } from 'react';
import './NotificationBell.css';

const API_BASE_URL = 'http://localhost:5000/api';

const NotificationBell = ({ anodeId }) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [anomalyHistory, setAnomalyHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  useEffect(() => {
    // Fetch anomaly history saat component mount
    fetchAnomalyHistory();

    // Update setiap 60 detik
    const interval = setInterval(() => {
      fetchAnomalyHistory();
    }, 60000);

    return () => clearInterval(interval);
  }, [anodeId]);

  useEffect(() => {
    // Close dropdown when clicking outside
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchAnomalyHistory = async () => {
    if (!anodeId) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/anode/${anodeId}/anomaly?hours=24&limit=50`);

      if (!response.ok) {
        throw new Error('Failed to fetch anomaly history');
      }

      const data = await response.json();

      // Filter hanya anomaly yang terdeteksi
      const anomalies = data.history.filter(item => item.is_anomaly);
      setAnomalyHistory(anomalies);

      // Hitung unread (misalnya anomaly dalam 1 jam terakhir)
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recentAnomalies = anomalies.filter(item =>
        new Date(item.timestamp) > oneHourAgo
      );
      setUnreadCount(recentAnomalies.length);

      setLoading(false);
    } catch (error) {
      console.error('Error fetching anomaly history:', error);
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;

      return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return timestamp;
    }
  };

  const getSeverityClass = (reason) => {
    if (reason.includes('Underprotect')) return 'severity-high';
    if (reason.includes('Overprotect')) return 'severity-medium';
    if (reason.includes('Z-score')) return 'severity-low';
    return 'severity-low';
  };

  const toggleDropdown = () => {
    setShowDropdown(!showDropdown);
  };

  return (
    <div className="notification-bell-container" ref={dropdownRef}>
      <button
        className="bell-button"
        onClick={toggleDropdown}
        aria-label="Anomaly Notifications"
      >
        <span className="bell-icon">🔔</span>
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {showDropdown && (
        <div className="notification-dropdown">
          <div className="notification-header">
            <h4>Anomaly History</h4>
            <span className="notification-subtitle">Anode {anodeId} - Last 24 Hours</span>
          </div>

          <div className="notification-list">
            {loading ? (
              <div className="notification-loading">
                <div className="loading-spinner-small"></div>
                <p>Loading...</p>
              </div>
            ) : anomalyHistory.length === 0 ? (
              <div className="notification-empty">
                <span className="empty-icon">✓</span>
                <p>No anomalies detected</p>
                <span className="empty-subtitle">All systems normal</span>
              </div>
            ) : (
              <>
                {anomalyHistory.map((anomaly, index) => (
                  <div
                    key={index}
                    className={`notification-item ${getSeverityClass(anomaly.anomaly_reason)}`}
                  >
                    <div className="notification-item-header">
                      <span className="notification-icon">⚠️</span>
                      <span className="notification-time">{formatTimestamp(anomaly.timestamp)}</span>
                    </div>
                    <div className="notification-content">
                      <div className="notification-reason">{anomaly.anomaly_reason}</div>
                      <div className="notification-values">
                        <span className="value-item">
                          Potential: {anomaly.potential_mv.toFixed(2)} mV
                        </span>
                        <span className="value-item">
                          Current: {anomaly.current_a.toFixed(3)} A
                        </span>
                      </div>
                      {(anomaly.z_score_potential || anomaly.z_score_current) && (
                        <div className="notification-zscores">
                          {anomaly.z_score_potential && (
                            <span className="zscore-badge">
                              Z(P): {anomaly.z_score_potential.toFixed(2)}
                            </span>
                          )}
                          {anomaly.z_score_current && (
                            <span className="zscore-badge">
                              Z(C): {anomaly.z_score_current.toFixed(2)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>

          {anomalyHistory.length > 0 && (
            <div className="notification-footer">
              <button className="view-all-button" onClick={() => setShowDropdown(false)}>
                Close
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
