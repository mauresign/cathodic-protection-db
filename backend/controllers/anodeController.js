const pool = require('../config/database');

/**
 * Get monitoring data for specific anode
 * @route GET /api/anode/:anodeId/monitoring
 */
const getAnodeMonitoring = async (req, res) => {
  const { anodeId } = req.params;
  const { hours = 1 } = req.query;

  // Validate anode ID
  if (!anodeId || anodeId < 1 || anodeId > 4) {
    return res.status(400).json({
      message: 'Invalid anode ID. Must be between 1 and 4'
    });
  }

  try {
    // Get latest prediction data (current value and predicted value)
    const latestQuery = `
      SELECT timestamp, actual_mv, predicted_mv, error_mv
      FROM anode_${anodeId}_predict
      ORDER BY timestamp DESC
      LIMIT 1
    `;

    const latestResult = await pool.query(latestQuery);

    let currentValue = null;
    let predictedValue = null;
    let timestamp = new Date().toISOString();

    if (latestResult.rows.length > 0) {
      const latest = latestResult.rows[0];
      currentValue = latest.actual_mv;
      predictedValue = latest.predicted_mv;
      timestamp = latest.timestamp;
    }

    // Get realtime history (for actual line in chart)
    const realtimeQuery = `
      SELECT timestamp, potential_mv
      FROM anode_${anodeId}_realtime
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      ORDER BY timestamp ASC
    `;

    const realtimeResult = await pool.query(realtimeQuery);

    // Get predict history (for predicted line in chart)
    const predictQuery = `
      SELECT timestamp, actual_mv, predicted_mv, error_mv
      FROM anode_${anodeId}_predict
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      ORDER BY timestamp ASC
    `;

    const predictResult = await pool.query(predictQuery);

    // Format response
    res.json({
      anode_id: parseInt(anodeId),
      current_value: currentValue,
      predicted_value: predictedValue,
      timestamp: timestamp,
      realtime_history: realtimeResult.rows.map(row => ({
        timestamp: row.timestamp,
        potential_mv: parseFloat(row.potential_mv)
      })),
      predict_history: predictResult.rows.map(row => ({
        timestamp: row.timestamp,
        actual_mv: row.actual_mv ? parseFloat(row.actual_mv) : null,
        predicted_mv: parseFloat(row.predicted_mv),
        error_mv: row.error_mv ? parseFloat(row.error_mv) : null
      }))
    });

  } catch (error) {
    console.error('Error fetching anode monitoring data:', error);
    res.status(500).json({
      message: 'Error fetching monitoring data',
      error: error.message
    });
  }
};

/**
 * Get monitoring data for all anodes
 * @route GET /api/anode/all
 */
const getAllAnodesMonitoring = async (req, res) => {
  try {
    const results = {};

    for (let anodeId = 1; anodeId <= 4; anodeId++) {
      const query = `
        SELECT timestamp, actual_mv, predicted_mv, error_mv
        FROM anode_${anodeId}_predict
        ORDER BY timestamp DESC
        LIMIT 1
      `;

      const result = await pool.query(query);

      if (result.rows.length > 0) {
        const latest = result.rows[0];
        results[`anode_${anodeId}`] = {
          current_value: latest.actual_mv,
          predicted_value: latest.predicted_mv,
          timestamp: latest.timestamp,
          error_mv: latest.error_mv
        };
      }
    }

    res.json(results);

  } catch (error) {
    console.error('Error fetching all anodes data:', error);
    res.status(500).json({
      message: 'Error fetching all anodes data',
      error: error.message
    });
  }
};

/**
 * Get anomaly detection data for specific anode
 * @route GET /api/anode/:anodeId/anomaly
 */
const getAnodeAnomaly = async (req, res) => {
  const { anodeId } = req.params;
  const { hours = 1, limit = 50 } = req.query;

  // Validate anode ID
  if (!anodeId || anodeId < 1 || anodeId > 4) {
    return res.status(400).json({
      message: 'Invalid anode ID. Must be between 1 and 4'
    });
  }

  try {
    // Get latest anomaly status
    const latestQuery = `
      SELECT
        timestamp,
        potential_mv,
        current_a,
        is_anomaly,
        anomaly_reason,
        z_score_potential,
        z_score_current
      FROM anode_${anodeId}_anomaly
      ORDER BY timestamp DESC
      LIMIT 1
    `;

    const latestResult = await pool.query(latestQuery);

    let latestAnomaly = null;
    if (latestResult.rows.length > 0) {
      latestAnomaly = {
        timestamp: latestResult.rows[0].timestamp,
        potential_mv: parseFloat(latestResult.rows[0].potential_mv),
        current_a: parseFloat(latestResult.rows[0].current_a),
        is_anomaly: latestResult.rows[0].is_anomaly,
        anomaly_reason: latestResult.rows[0].anomaly_reason,
        z_score_potential: latestResult.rows[0].z_score_potential ? parseFloat(latestResult.rows[0].z_score_potential) : null,
        z_score_current: latestResult.rows[0].z_score_current ? parseFloat(latestResult.rows[0].z_score_current) : null
      };
    }

    // Get anomaly history (only anomalies, not normal data)
    const historyQuery = `
      SELECT
        timestamp,
        potential_mv,
        current_a,
        is_anomaly,
        anomaly_reason,
        z_score_potential,
        z_score_current
      FROM anode_${anodeId}_anomaly
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
        AND is_anomaly = true
      ORDER BY timestamp DESC
      LIMIT ${limit}
    `;

    const historyResult = await pool.query(historyQuery);

    // Get total count (including normal data) for statistics
    const statsQuery = `
      SELECT COUNT(*) as total_count,
             SUM(CASE WHEN is_anomaly = true THEN 1 ELSE 0 END) as anomaly_count
      FROM anode_${anodeId}_anomaly
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
    `;

    const statsResult = await pool.query(statsQuery);
    const totalCount = parseInt(statsResult.rows[0].total_count);
    const anomalyCount = parseInt(statsResult.rows[0].anomaly_count);

    // Format response
    res.json({
      anode_id: parseInt(anodeId),
      latest: latestAnomaly,
      statistics: {
        total_records: totalCount,
        anomaly_count: anomalyCount,
        normal_count: totalCount - anomalyCount,
        anomaly_rate: totalCount > 0 ? ((anomalyCount / totalCount) * 100).toFixed(2) : 0
      },
      history: historyResult.rows.map(row => ({
        timestamp: row.timestamp,
        potential_mv: parseFloat(row.potential_mv),
        current_a: parseFloat(row.current_a),
        is_anomaly: row.is_anomaly,
        anomaly_reason: row.anomaly_reason,
        z_score_potential: row.z_score_potential ? parseFloat(row.z_score_potential) : null,
        z_score_current: row.z_score_current ? parseFloat(row.z_score_current) : null
      }))
    });

  } catch (error) {
    console.error('Error fetching anomaly data:', error);
    res.status(500).json({
      message: 'Error fetching anomaly data',
      error: error.message
    });
  }
};

/**
 * Get anomaly detection summary for all anodes
 * @route GET /api/anode/all/anomaly
 */
const getAllAnodesAnomaly = async (req, res) => {
  try {
    const results = {};

    for (let anodeId = 1; anodeId <= 4; anodeId++) {
      const query = `
        SELECT
          timestamp,
          potential_mv,
          current_a,
          is_anomaly,
          anomaly_reason,
          z_score_potential,
          z_score_current
        FROM anode_${anodeId}_anomaly
        ORDER BY timestamp DESC
        LIMIT 1
      `;

      const result = await pool.query(query);

      if (result.rows.length > 0) {
        const latest = result.rows[0];
        results[`anode_${anodeId}`] = {
          timestamp: latest.timestamp,
          potential_mv: parseFloat(latest.potential_mv),
          current_a: parseFloat(latest.current_a),
          is_anomaly: latest.is_anomaly,
          anomaly_reason: latest.anomaly_reason,
          z_score_potential: latest.z_score_potential ? parseFloat(latest.z_score_potential) : null,
          z_score_current: latest.z_score_current ? parseFloat(latest.z_score_current) : null
        };
      } else {
        results[`anode_${anodeId}`] = null;
      }
    }

    res.json(results);

  } catch (error) {
    console.error('Error fetching all anodes anomaly data:', error);
    res.status(500).json({
      message: 'Error fetching all anodes anomaly data',
      error: error.message
    });
  }
};

/**
 * Get trend analysis data for specific anode
 * @route GET /api/anode/:anodeId/trend
 */
const getAnodeTrend = async (req, res) => {
  const { anodeId } = req.params;

  // Validate anode ID
  if (!anodeId || anodeId < 1 || anodeId > 4) {
    return res.status(400).json({
      message: 'Invalid anode ID. Must be between 1 and 4'
    });
  }

  try {
    // Get latest trend analysis
    const query = `
      SELECT
        timestamp,
        potential_mv,
        current_a,
        trend_category,
        trend_direction,
        slope_mv_per_second,
        slope_mv_per_hour,
        r_squared,
        mean_potential,
        std_potential
      FROM anode_${anodeId}_trend
      ORDER BY timestamp DESC
      LIMIT 1
    `;

    const result = await pool.query(query);

    if (result.rows.length === 0) {
      return res.json({
        anode_id: parseInt(anodeId),
        trend: null,
        message: 'No trend data available'
      });
    }

    const trendData = result.rows[0];

    res.json({
      anode_id: parseInt(anodeId),
      trend: {
        timestamp: trendData.timestamp,
        potential_mv: parseFloat(trendData.potential_mv),
        current_a: parseFloat(trendData.current_a),
        category: trendData.trend_category,
        direction: trendData.trend_direction,
        slope_mv_per_second: parseFloat(trendData.slope_mv_per_second),
        slope_mv_per_hour: parseFloat(trendData.slope_mv_per_hour),
        r_squared: parseFloat(trendData.r_squared),
        mean_potential: parseFloat(trendData.mean_potential),
        std_potential: parseFloat(trendData.std_potential)
      }
    });

  } catch (error) {
    console.error('Error fetching trend data:', error);
    res.status(500).json({
      message: 'Error fetching trend data',
      error: error.message
    });
  }
};

/**
 * Get trend analysis for all anodes
 * @route GET /api/anode/all/trend
 */
const getAllAnodesTrend = async (req, res) => {
  try {
    const results = {};

    for (let anodeId = 1; anodeId <= 4; anodeId++) {
      const query = `
        SELECT
          timestamp,
          potential_mv,
          current_a,
          trend_category,
          trend_direction,
          slope_mv_per_second,
          slope_mv_per_hour,
          r_squared,
          mean_potential,
          std_potential
        FROM anode_${anodeId}_trend
        ORDER BY timestamp DESC
        LIMIT 1
      `;

      const result = await pool.query(query);

      if (result.rows.length > 0) {
        const trendData = result.rows[0];
        results[`anode_${anodeId}`] = {
          timestamp: trendData.timestamp,
          potential_mv: parseFloat(trendData.potential_mv),
          current_a: parseFloat(trendData.current_a),
          category: trendData.trend_category,
          direction: trendData.trend_direction,
          slope_mv_per_second: parseFloat(trendData.slope_mv_per_second),
          slope_mv_per_hour: parseFloat(trendData.slope_mv_per_hour),
          r_squared: parseFloat(trendData.r_squared),
          mean_potential: parseFloat(trendData.mean_potential),
          std_potential: parseFloat(trendData.std_potential)
        };
      } else {
        results[`anode_${anodeId}`] = null;
      }
    }

    res.json(results);

  } catch (error) {
    console.error('Error fetching all anodes trend data:', error);
    res.status(500).json({
      message: 'Error fetching all anodes trend data',
      error: error.message
    });
  }
};

module.exports = {
  getAnodeMonitoring,
  getAllAnodesMonitoring,
  getAnodeAnomaly,
  getAllAnodesAnomaly,
  getAnodeTrend,
  getAllAnodesTrend
};
