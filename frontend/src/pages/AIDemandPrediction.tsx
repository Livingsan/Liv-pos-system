import { useState, useRef } from 'react';
import api from '../api';

interface ForecastItem {
  productId: string;
  productName: string;
  currentStock: number;
  predictedDemand: number;
  recommendation: string;
  unit?: string;
  pricingType?: 'UNIT' | 'WEIGHT';
}

const formatQuantity = (value: number, unit?: string) => {
  const formattedUnit = unit || 'Piece';
  if (['Kg', 'Gram', 'Litre', 'ml'].includes(formattedUnit)) {
    return `${Number(value).toFixed(3).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')} ${formattedUnit}`;
  }
  if (Number.isInteger(value)) {
    return `${value} ${formattedUnit === 'Piece' ? (value === 1 ? 'Piece' : 'Pieces') : formattedUnit}`;
  }
  return `${Number(value).toFixed(2)} ${formattedUnit}`;
};

export function AIDemandPrediction() {
  const [predictions, setPredictions] = useState<ForecastItem[]>([]);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const startAnalysis = async () => {
    setLoading(true);
    setErrorMessage(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await api.get('/ai/forecast', {
        signal: controller.signal
      });
      setPredictions(res.data.predictions || []);
      setHasAnalyzed(true);
    } catch (err: any) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
        setErrorMessage('Demand analysis was stopped.');
      } else {
        console.error('Error running AI demand forecast', err);
        const msg = err.response?.data?.message || 'Could not complete demand forecast. Please ensure the backend and local AI service are active.';
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const stopAnalysis = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    setErrorMessage('Demand analysis was stopped.');
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 className="text-gradient">AI Demand Prediction</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Forecast upcoming product demand and view actionable inventory replenishment insights.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {loading ? (
            <button
              className="btn btn-danger"
              onClick={stopAnalysis}
              style={{ padding: '0.55rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <span>⏹</span> Stop Analysis
            </button>
          ) : (
            <button
              className="btn btn-primary"
              onClick={startAnalysis}
              style={{ padding: '0.55rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <span>▶</span> {hasAnalyzed ? 'Re-Analyze Demand' : 'Start Analysis'}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div style={{
          padding: '0.9rem 1.25rem',
          background: errorMessage.includes('stopped') ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          border: `1px solid ${errorMessage.includes('stopped') ? 'var(--accent)' : 'var(--danger)'}`,
          borderRadius: '8px',
          color: errorMessage.includes('stopped') ? 'var(--accent)' : 'var(--danger)',
          marginBottom: '1.5rem',
          fontSize: '0.9rem',
          fontWeight: 600,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>{errorMessage.includes('stopped') ? 'ℹ️' : '⚠️'} {errorMessage}</span>
          <button
            onClick={() => setErrorMessage(null)}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1rem', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {loading ? (
        <div className="glass-panel" style={{ padding: '3.5rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid var(--border)',
            borderTopColor: 'var(--primary)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1.25rem auto'
          }} />
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
          <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.4rem' }}>
            Analyzing inventory demand...
          </div>
          <div style={{ fontSize: '0.85rem' }}>
            Processing historical sales trends and product inventory levels.
          </div>
          <div style={{ marginTop: '1.5rem' }}>
            <button
              className="btn btn-danger"
              onClick={stopAnalysis}
              style={{ fontSize: '0.85rem', padding: '0.4rem 1rem' }}
            >
              Stop Analysis
            </button>
          </div>
        </div>
      ) : !hasAnalyzed ? (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📊</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
            Ready to Analyze Demand
          </div>
          <p style={{ maxWidth: '500px', margin: '0 auto 1.5rem auto', fontSize: '0.9rem', lineHeight: '1.5' }}>
            Click the button below to generate 7-day sales demand predictions and reorder recommendations for your product inventory.
          </p>
          <button className="btn btn-primary" onClick={startAnalysis} style={{ padding: '0.65rem 1.5rem' }}>
            ▶ Start Analysis
          </button>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Current Stock</th>
                <th>Predicted Demand (7 Days)</th>
                <th>Reorder Recommendation</th>
              </tr>
            </thead>
            <tbody>
              {predictions.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                    No inventory products found for analysis.
                  </td>
                </tr>
              ) : (
                predictions.map(item => {
                  const unit = item.unit || 'Piece';
                  const isCritical = item.recommendation.toUpperCase().includes('CRITICAL');
                  const isModerate = item.recommendation.toUpperCase().includes('MODERATE');
                  return (
                    <tr key={item.productId}>
                      <td style={{ fontWeight: 600 }}>{item.productName}</td>
                      <td>{formatQuantity(item.currentStock, unit)}</td>
                      <td style={{ fontWeight: 'bold', color: 'var(--primary)', fontSize: '1rem' }}>
                        {formatQuantity(item.predictedDemand, unit)}
                      </td>
                      <td>
                        <span style={{
                          padding: '0.35rem 0.75rem',
                          borderRadius: '6px',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          display: 'inline-block',
                          backgroundColor: isCritical ? 'rgba(239,68,68,0.12)' :
                                         isModerate ? 'rgba(245,158,11,0.12)' : 'rgba(34,197,94,0.12)',
                          color: isCritical ? 'var(--danger)' :
                                 isModerate ? 'var(--accent)' : 'var(--success)',
                          border: `1px solid ${isCritical ? 'rgba(239,68,68,0.25)' : isModerate ? 'rgba(245,158,11,0.25)' : 'rgba(34,197,94,0.25)'}`
                        }}>
                          {item.recommendation}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
