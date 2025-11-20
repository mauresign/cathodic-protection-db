"""
FastAPI for Cathodic Protection Real-time Analysis
Fetches data directly from PostgreSQL database (anode_X_analysis tables)
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timedelta
import psycopg2
from psycopg2.extras import RealDictCursor
import uvicorn

# =============================================================================
# DATABASE CONFIGURATION
# =============================================================================
DB_CONFIG = {
    'host': '203.189.120.153',
    'database': 'postgres',
    'user': 'felicity',
    'password': 'felicity9999',
    'port': 5432
}

# =============================================================================
# PYDANTIC MODELS
# =============================================================================
class AnalysisData(BaseModel):
    timestamp: str
    potential_actual_mv: float
    potential_predict_1min_mv: Optional[float]
    health_status: str
    is_anomaly: bool
    z_score: float
    trend_slope: float
    trend_class: str
    temperature: Optional[float]
    humidity: Optional[float]
    soil_moisture: Optional[float]
    processing_time_ms: Optional[float]

class AnodeResponse(BaseModel):
    anode_id: int
    latest_data: Optional[AnalysisData]
    history: List[AnalysisData]
    history_count: int

class HealthResponse(BaseModel):
    status: str
    timestamp: str
    database: str

# New models for predict/realtime data
class RealtimeData(BaseModel):
    timestamp: str
    potential_mv: float

class PredictData(BaseModel):
    timestamp: str
    actual_mv: Optional[float]
    predicted_mv: float
    error_mv: Optional[float]

class MonitoringResponse(BaseModel):
    anode_id: int
    current_value: Optional[float]
    predicted_value: Optional[float]
    timestamp: str
    realtime_history: List[RealtimeData]
    predict_history: List[PredictData]

# =============================================================================
# DATABASE HELPER FUNCTIONS
# =============================================================================
def get_db_connection():
    """Create database connection"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        return conn
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Database connection failed: {str(e)}")

def row_to_analysis_data(row):
    """Convert database row to AnalysisData model"""
    return AnalysisData(
        timestamp=row['timestamp'].isoformat() if row['timestamp'] else None,
        potential_actual_mv=float(row['potential_actual_mv']) if row['potential_actual_mv'] is not None else 0.0,
        potential_predict_1min_mv=float(row['potential_predict_1min_mv']) if row['potential_predict_1min_mv'] is not None else None,
        health_status=row['health_status'] or 'Unknown',
        is_anomaly=bool(row['is_anomaly']) if row['is_anomaly'] is not None else False,
        z_score=float(row['z_score']) if row['z_score'] is not None else 0.0,
        trend_slope=float(row['trend_slope']) if row['trend_slope'] is not None else 0.0,
        trend_class=row['trend_class'] or 'Stable',
        temperature=float(row['temperature']) if row['temperature'] is not None else None,
        humidity=float(row['humidity']) if row['humidity'] is not None else None,
        soil_moisture=float(row['soil_moisture']) if row['soil_moisture'] is not None else None,
        processing_time_ms=float(row['processing_time_ms']) if row['processing_time_ms'] is not None else None
    )

# =============================================================================
# FASTAPI APPLICATION
# =============================================================================
app = FastAPI(
    title="Cathodic Protection Analysis API",
    description="Real-time API for cathodic protection analysis data from PostgreSQL",
    version="1.0.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =============================================================================
# API ENDPOINTS
# =============================================================================

@app.get("/", tags=["Root"])
async def root():
    """Root endpoint"""
    return {
        "message": "Cathodic Protection Analysis API",
        "version": "1.0.0",
        "description": "Fetches real-time analysis data from PostgreSQL database",
        "endpoints": {
            "health": "/health",
            "anode_latest": "/anode/{anode_id}/latest",
            "anode_history": "/anode/{anode_id}/history",
            "anode_complete": "/anode/{anode_id}/complete",
            "anode_monitoring": "/anode/{anode_id}/monitoring"
        }
    }

@app.get("/health", response_model=HealthResponse, tags=["Health"])
async def health_check():
    """Health check endpoint"""
    try:
        conn = get_db_connection()
        conn.close()
        return {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "database": f"{DB_CONFIG['database']}@{DB_CONFIG['host']}"
        }
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Database unhealthy: {str(e)}")

@app.get("/anode/{anode_id}/latest", tags=["Analysis"])
async def get_latest_analysis(anode_id: int):
    """Get latest analysis data for specific anode"""
    if anode_id not in range(1, 5):
        raise HTTPException(status_code=400, detail="Anode ID must be between 1 and 4")

    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        query = f"""
            SELECT timestamp, potential_actual_mv, potential_predict_1min_mv,
                   health_status, is_anomaly, z_score, trend_slope, trend_class,
                   temperature, humidity, soil_moisture, processing_time_ms
            FROM anode_{anode_id}_analysis
            ORDER BY timestamp DESC
            LIMIT 1
        """

        cursor.execute(query)
        row = cursor.fetchone()
        cursor.close()
        conn.close()

        if not row:
            raise HTTPException(status_code=404, detail=f"No data found for Anode {anode_id}")

        return row_to_analysis_data(row)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/anode/{anode_id}/history", tags=["Analysis"])
async def get_history_analysis(anode_id: int, hours: int = 1):
    """Get historical analysis data for specific anode"""
    if anode_id not in range(1, 5):
        raise HTTPException(status_code=400, detail="Anode ID must be between 1 and 4")

    if hours < 1 or hours > 24:
        raise HTTPException(status_code=400, detail="Hours must be between 1 and 24")

    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        time_threshold = datetime.now() - timedelta(hours=hours)

        query = f"""
            SELECT timestamp, potential_actual_mv, potential_predict_1min_mv,
                   health_status, is_anomaly, z_score, trend_slope, trend_class,
                   temperature, humidity, soil_moisture, processing_time_ms
            FROM anode_{anode_id}_analysis
            WHERE timestamp >= %s
            ORDER BY timestamp ASC
        """

        cursor.execute(query, (time_threshold,))
        rows = cursor.fetchall()
        cursor.close()
        conn.close()

        history = [row_to_analysis_data(row) for row in rows]

        return {
            "anode_id": anode_id,
            "history": history,
            "count": len(history),
            "hours": hours
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/anode/{anode_id}/complete", response_model=AnodeResponse, tags=["Analysis"])
async def get_complete_analysis(anode_id: int, history_hours: int = 1):
    """
    **RECOMMENDED ENDPOINT**
    Get complete analysis data: latest + history for specific anode
    """
    if anode_id not in range(1, 5):
        raise HTTPException(status_code=400, detail="Anode ID must be between 1 and 4")

    if history_hours < 1 or history_hours > 24:
        raise HTTPException(status_code=400, detail="History hours must be between 1 and 24")

    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        # Get latest data
        latest_query = f"""
            SELECT timestamp, potential_actual_mv, potential_predict_1min_mv,
                   health_status, is_anomaly, z_score, trend_slope, trend_class,
                   temperature, humidity, soil_moisture, processing_time_ms
            FROM anode_{anode_id}_analysis
            ORDER BY timestamp DESC
            LIMIT 1
        """

        cursor.execute(latest_query)
        latest_row = cursor.fetchone()

        # Get history
        time_threshold = datetime.now() - timedelta(hours=history_hours)

        history_query = f"""
            SELECT timestamp, potential_actual_mv, potential_predict_1min_mv,
                   health_status, is_anomaly, z_score, trend_slope, trend_class,
                   temperature, humidity, soil_moisture, processing_time_ms
            FROM anode_{anode_id}_analysis
            WHERE timestamp >= %s
            ORDER BY timestamp ASC
        """

        cursor.execute(history_query, (time_threshold,))
        history_rows = cursor.fetchall()

        cursor.close()
        conn.close()

        latest_data = row_to_analysis_data(latest_row) if latest_row else None
        history = [row_to_analysis_data(row) for row in history_rows]

        return {
            "anode_id": anode_id,
            "latest_data": latest_data,
            "history": history,
            "history_count": len(history)
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/anode/all/latest", tags=["Analysis"])
async def get_all_latest_analysis():
    """Get latest analysis data for all anodes"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        results = {}

        for anode_id in range(1, 5):
            query = f"""
                SELECT timestamp, potential_actual_mv, potential_predict_1min_mv,
                       health_status, is_anomaly, z_score, trend_slope, trend_class,
                       temperature, humidity, soil_moisture, processing_time_ms
                FROM anode_{anode_id}_analysis
                ORDER BY timestamp DESC
                LIMIT 1
            """

            cursor.execute(query)
            row = cursor.fetchone()

            if row:
                results[f"anode_{anode_id}"] = row_to_analysis_data(row)

        cursor.close()
        conn.close()

        return results

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/anode/{anode_id}/monitoring", response_model=MonitoringResponse, tags=["Monitoring"])
async def get_monitoring_data(anode_id: int, hours: int = 1):
    """
    Get monitoring data from anode_x_predict and anode_x_realtime tables
    - Current value and predicted value from anode_x_predict (latest)
    - Realtime history from anode_x_realtime
    - Predict history from anode_x_predict
    """
    if anode_id not in range(1, 5):
        raise HTTPException(status_code=400, detail="Anode ID must be between 1 and 4")

    if hours < 1 or hours > 24:
        raise HTTPException(status_code=400, detail="Hours must be between 1 and 24")

    try:
        conn = get_db_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        # Get latest prediction data (current and predicted values)
        latest_predict_query = f"""
            SELECT timestamp, actual_mv, predicted_mv, error_mv
            FROM anode_{anode_id}_predict
            ORDER BY timestamp DESC
            LIMIT 1
        """
        cursor.execute(latest_predict_query)
        latest_predict = cursor.fetchone()

        current_value = None
        predicted_value = None
        timestamp = datetime.now().isoformat()

        if latest_predict:
            current_value = float(latest_predict['actual_mv']) if latest_predict['actual_mv'] is not None else None
            predicted_value = float(latest_predict['predicted_mv']) if latest_predict['predicted_mv'] is not None else None
            timestamp = latest_predict['timestamp'].isoformat() if latest_predict['timestamp'] else timestamp

        # Get realtime history (for actual line in chart)
        time_threshold = datetime.now() - timedelta(hours=hours)
        realtime_query = f"""
            SELECT timestamp, potential_mv
            FROM anode_{anode_id}_realtime
            WHERE timestamp >= %s
            ORDER BY timestamp ASC
        """
        cursor.execute(realtime_query, (time_threshold,))
        realtime_rows = cursor.fetchall()

        realtime_history = [
            RealtimeData(
                timestamp=row['timestamp'].isoformat() if row['timestamp'] else None,
                potential_mv=float(row['potential_mv']) if row['potential_mv'] is not None else 0.0
            )
            for row in realtime_rows
        ]

        # Get predict history (for predicted line in chart)
        predict_query = f"""
            SELECT timestamp, actual_mv, predicted_mv, error_mv
            FROM anode_{anode_id}_predict
            WHERE timestamp >= %s
            ORDER BY timestamp ASC
        """
        cursor.execute(predict_query, (time_threshold,))
        predict_rows = cursor.fetchall()

        predict_history = [
            PredictData(
                timestamp=row['timestamp'].isoformat() if row['timestamp'] else None,
                actual_mv=float(row['actual_mv']) if row['actual_mv'] is not None else None,
                predicted_mv=float(row['predicted_mv']) if row['predicted_mv'] is not None else 0.0,
                error_mv=float(row['error_mv']) if row['error_mv'] is not None else None
            )
            for row in predict_rows
        ]

        cursor.close()
        conn.close()

        return MonitoringResponse(
            anode_id=anode_id,
            current_value=current_value,
            predicted_value=predicted_value,
            timestamp=timestamp,
            realtime_history=realtime_history,
            predict_history=predict_history
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

# =============================================================================
# RUN SERVER
# =============================================================================
if __name__ == "__main__":
    print("\n" + "="*80)
    print(" "*20 + "CATHODIC PROTECTION ANALYSIS API")
    print("="*80)
    print("\nStarting API server...")
    print(f"Database: {DB_CONFIG['database']}@{DB_CONFIG['host']}")
    print("="*80 + "\n")

    uvicorn.run(
        "api_postgres:app",
        host="0.0.0.0",
        port=8005,
        reload=False,
        log_level="info"
    )
