const express = require('express');
const router = express.Router();
const {
  getAnodeMonitoring,
  getAllAnodesMonitoring,
  getAnodeAnomaly,
  getAllAnodesAnomaly,
  getAnodeTrend,
  getAllAnodesTrend
} = require('../controllers/anodeController');

// Get monitoring data for specific anode
router.get('/:anodeId/monitoring', getAnodeMonitoring);

// Get anomaly detection data for specific anode
router.get('/:anodeId/anomaly', getAnodeAnomaly);

// Get trend analysis data for specific anode
router.get('/:anodeId/trend', getAnodeTrend);

// Get monitoring data for all anodes
router.get('/all/monitoring', getAllAnodesMonitoring);

// Get anomaly data for all anodes
router.get('/all/anomaly', getAllAnodesAnomaly);

// Get trend data for all anodes
router.get('/all/trend', getAllAnodesTrend);

module.exports = router;
