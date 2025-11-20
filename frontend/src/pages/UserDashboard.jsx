import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import AnodeDashboard from '../components/AnodeDashboard';
import './UserDashboard.css';

const UserDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showAnodeDropdown, setShowAnodeDropdown] = useState(false);
  const [selectedAnode, setSelectedAnode] = useState('1'); // Default Anode 1
  const [currentView, setCurrentView] = useState('monitoring'); // 'monitoring' or 'profile'
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const handleAnodeSelect = (id) => {
    setSelectedAnode(id.toString());
    setCurrentView('monitoring'); // Langsung ke monitoring view saat pilih anode
    setShowAnodeDropdown(false);
  };

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value
    });
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    // Validasi
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('Password baru dan konfirmasi tidak sama');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordError('Password minimal 6 karakter');
      return;
    }

    try {
      // Nanti bisa diganti dengan API call
      // await userService.changePassword(passwordData);

      setPasswordSuccess('Password berhasil diubah!');
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        setPasswordSuccess('');
      }, 2000);
    } catch (error) {
      setPasswordError('Gagal mengubah password. Coba lagi.');
    }
  };

  return (
    <div className="user-dashboard">
      <header className="dashboard-header">
        <div className="header-left">
          <h2>Cathodic Protection Dashboard</h2>
          <div className="header-nav">
            <div className="anode-dropdown">
              <button
                className="dropdown-toggle"
                onClick={() => setShowAnodeDropdown(!showAnodeDropdown)}
              >
                {currentView === 'monitoring' ? `Anode ${selectedAnode}` : 'Select Anode'} ▼
              </button>
              {showAnodeDropdown && (
                <div className="dropdown-menu">
                  {[1, 2, 3, 4, 5].map((id) => (
                    <button
                      key={id}
                      className={`dropdown-item ${selectedAnode === id.toString() ? 'active' : ''}`}
                      onClick={() => handleAnodeSelect(id)}
                    >
                      Anode {id}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              className={`nav-button ${currentView === 'profile' ? 'active' : ''}`}
              onClick={() => setCurrentView('profile')}
            >
              Profile
            </button>
          </div>
        </div>
        <div className="header-actions">
          <span>Welcome, {user?.username}</span>
          <button onClick={logout} className="logout-button">Logout</button>
        </div>
      </header>

      <div className="dashboard-content">
        {currentView === 'monitoring' ? (
          <AnodeDashboard anodeId={selectedAnode} />
        ) : (
          <div className="profile-view">
            <div className="profile-section">
              <div className="profile-card">
                <h2>Informasi Profil</h2>
                <div className="profile-info">
                  <div className="info-row">
                    <span className="info-label">Username</span>
                    <span className="info-value">{user?.username}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Email</span>
                    <span className="info-value">{user?.email}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Role / Hak Akses</span>
                    <span className="info-value">
                      <span className={`role-badge ${user?.role}`}>
                        {user?.role === 'admin' ? 'Administrator' : 'User'}
                      </span>
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Status Akun</span>
                    <span className="info-value">
                      <span className="status-active">Active</span>
                    </span>
                  </div>
                </div>
                <button
                  className="change-password-btn"
                  onClick={() => setShowPasswordModal(true)}
                >
                  Ubah Password
                </button>
              </div>

              <div className="access-card">
                <h3>Hak Akses</h3>
                <div className="access-list">
                  <div className="access-item">
                    <span className="access-icon">✓</span>
                    <span>Lihat monitoring anode real-time</span>
                  </div>
                  <div className="access-item">
                    <span className="access-icon">✓</span>
                    <span>Akses historical data</span>
                  </div>
                  <div className="access-item">
                    <span className="access-icon">✓</span>
                    <span>Download laporan monitoring</span>
                  </div>
                  {user?.role === 'admin' && (
                    <>
                      <div className="access-item">
                        <span className="access-icon">✓</span>
                        <span>Kelola user sistem</span>
                      </div>
                      <div className="access-item">
                        <span className="access-icon">✓</span>
                        <span>Konfigurasi sistem</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="system-info-card">
                <h3>Informasi Sistem</h3>
                <p>Cathodic Protection Monitoring System adalah sistem monitoring proteksi katodik untuk infrastruktur pipa.</p>
                <p>Sistem ini menyediakan monitoring real-time untuk 5 anode yang berbeda.</p>
                <p className="contact-info">
                  <strong>Butuh bantuan?</strong> Hubungi administrator sistem Anda.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal password-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Ubah Password</h2>

            {passwordError && <div className="error-message">{passwordError}</div>}
            {passwordSuccess && <div className="success-message">{passwordSuccess}</div>}

            <form onSubmit={handlePasswordSubmit}>
              <div className="form-group">
                <label>Password Saat Ini</label>
                <input
                  type="password"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  required
                  autoComplete="current-password"
                />
              </div>

              <div className="form-group">
                <label>Password Baru</label>
                <input
                  type="password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  required
                  autoComplete="new-password"
                  minLength="6"
                />
                <small className="form-hint">Minimal 6 karakter</small>
              </div>

              <div className="form-group">
                <label>Konfirmasi Password Baru</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordChange}
                  required
                  autoComplete="new-password"
                />
              </div>

              <div className="modal-actions">
                <button type="submit" className="submit-button">
                  Ubah Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordData({
                      currentPassword: '',
                      newPassword: '',
                      confirmPassword: ''
                    });
                    setPasswordError('');
                    setPasswordSuccess('');
                  }}
                  className="cancel-button"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
