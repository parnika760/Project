import React from 'react';

/**
 * Hidden professional report template for PDF export
 * Uses jsPDF + html2canvas for high-quality rendering
 */
export default function ProfessionalReportDiv({
  fruit = 'Unknown',
  disease = 'Unknown',
  confidence = 0,
  severity = 'Unknown',
  causalAgent = 'Unknown',
  treatment = 'No treatment available',
  description = 'Treatment not available',
  ripeness = 'Unknown',
  multiLabels = [],
  imageUrl = null,
  reportId = null,
  reportDate = null
}) {
  // Generate report ID if not provided
  const finalReportId = reportId || `FG-${Date.now()}`;
  const finalReportDate = reportDate || new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Determine market grade based on severity
  const marketGrade = severity === 'Severe' ? '❌ Reject' : '✅ Sellable';
  const shelfLife = severity === 'Severe' ? '1-2 days remaining' : '5-7 days remaining';

  // Disease type mapping
  const diseaseTypeMap = {
    'Anthracnose': 'Fungal',
    'Rot': 'Fungal',
    'Scab': 'Fungal',
    'Blotch': 'Fungal',
    'Alternaria': 'Fungal',
    'Black Mould Rot': 'Fungal',
    'Black Mold Rot': 'Fungal',
    'Stem End Rot': 'Fungal',
    'Cercospora': 'Fungal',
    'Bacterial Blight': 'Bacterial',
    'Bacterial_Blight': 'Bacterial',
    'Fruit Fly': 'Pest',
    'Fruitfly': 'Pest',
    'Default': 'Unknown'
  };
  const diseaseType = diseaseTypeMap[disease] || diseaseTypeMap['Default'];

  // Uncertainty score logic
  const getUncertaintyScore = (conf) => {
    if (conf > 0.85) return 'Low';
    if (conf > 0.60) return 'Medium';
    return 'High';
  };
  const uncertaintyScore = getUncertaintyScore(confidence);

  // Secondary detection
  const secondaryDetection = multiLabels.length > 0 
    ? `${multiLabels[0].name} — ${(multiLabels[0].confidence * 100).toFixed(1)}%`
    : 'None detected';

  // Spread risk color based on confidence
  const riskPosition = Math.min(confidence * 100, 100);

  const contentStyle = `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    #report-preview {
      font-family: 'Inter', sans-serif;
      background: white;
      width: 794px;
      margin: 0 auto;
      color: #0f172a;
      line-height: 1.5;
    }
    
    /* HEADER BAND */
    .report-header {
      background: #1e293b;
      color: white;
      padding: 24px 40px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
    }
    
    .report-header-left h1 {
      font-size: 28px;
      font-weight: 700;
      margin: 0 0 4px 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .report-header-left p {
      font-size: 12px;
      font-weight: 300;
      letter-spacing: 0.05em;
    }
    
    .report-header-right {
      text-align: right;
      font-size: 11px;
    }
    
    .report-header-right p {
      margin: 2px 0;
    }
    
    .report-header-right .report-id {
      font-weight: 600;
      margin-bottom: 4px;
    }
    
    /* DIVIDER */
    .divider {
      height: 1px;
      background: #cbd5e1;
      width: 100%;
    }
    
    /* MAIN CONTENT */
    .report-content {
      padding: 40px;
    }
    
    /* SECTION 1: SCAN OVERVIEW */
    .section {
      margin-bottom: 32px;
    }
    
    .section-title {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.1em;
      color: #64748b;
      text-transform: uppercase;
      margin-bottom: 16px;
      display: block;
    }
    
    .scan-overview {
      display: grid;
      grid-template-columns: 1fr 1.5fr;
      gap: 24px;
      background: white;
    }
    
    .scan-overview-left {
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    
    .scan-image {
      width: 200px;
      height: 200px;
      border-radius: 8px;
      border: 2px solid #e2e8f0;
      background: #f8fafc;
      overflow: hidden;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 60px;
    }
    
    .scan-image img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .image-label {
      font-size: 11px;
      color: #94a3b8;
      font-weight: 500;
    }
    
    .scan-metrics {
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: #f8fafc;
      border-radius: 8px;
      padding: 20px;
      border: 1px solid #e2e8f0;
    }
    
    .metric-row {
      display: grid;
      grid-template-columns: 120px 1fr;
      gap: 16px;
      align-items: center;
    }
    
    .metric-row .label {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.05em;
      color: #64748b;
      text-transform: uppercase;
    }
    
    .metric-row .value {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
    }
    
    /* SECTION 2: DISEASE ANALYSIS */
    .disease-analysis {
      background: #f8fafc;
      padding: 20px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
    }
    
    .analysis-column {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .analysis-item-label {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.05em;
      color: #64748b;
      text-transform: uppercase;
    }
    
    .analysis-item-value {
      font-size: 13px;
      color: #334155;
      font-style: italic;
      line-height: 1.5;
    }
    
    .badge-secondary {
      display: inline-block;
      background: #1e293b;
      color: white;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 500;
      width: fit-content;
      margin-top: 4px;
    }
    
    /* SECTION 3: TREATMENT PROTOCOL */
    .treatment-protocol {
      background: white;
      padding: 20px;
      border-radius: 8px;
      border-left: 4px solid #1e293b;
      border: 1px solid #e2e8f0;
      border-left: 4px solid #1e293b;
    }
    
    .treatment-item {
      margin-bottom: 16px;
    }
    
    .treatment-item:last-child {
      margin-bottom: 0;
    }
    
    .treatment-item-title {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.05em;
      color: #64748b;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    
    .treatment-item-content {
      font-size: 13px;
      color: #334155;
      line-height: 1.6;
    }
    
    .treatment-item-content.bold {
      font-weight: 600;
      color: #0f172a;
    }
    
    /* SECTION 4: RISK FORECAST */
    .risk-forecast {
      background: #f0f4f8;
      padding: 20px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
    }
    
    .risk-bar-container {
      margin: 16px 0;
      position: relative;
      height: 24px;
      background: #e2e8f0;
      border-radius: 12px;
      display: flex;
      align-items: center;
      padding: 0 8px;
    }
    
    .risk-labels {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      font-weight: 600;
      color: #475569;
      margin-bottom: 4px;
      letter-spacing: 0.05em;
    }
    
    .risk-indicator {
      position: absolute;
      top: 4px;
      width: 16px;
      height: 16px;
      background: #ef4444;
      border-radius: 50%;
      border: 2px solid white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      transform: translateX(-8px);
    }
    
    .risk-text {
      font-size: 12px;
      color: #334155;
      margin-top: 12px;
      line-height: 1.5;
    }
    
    /* SECTION 5: RECOMMENDED ACTIONS */
    .recommended-actions {
      background: white;
    }
    
    .action-checklist {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    
    .action-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      font-size: 12px;
      color: #334155;
      padding: 8px 0;
    }
    
    .action-checkbox {
      width: 18px;
      height: 18px;
      border: 2px solid #cbd5e1;
      border-radius: 2px;
      flex-shrink: 0;
      margin-top: 2px;
      background: white;
    }
    
    /* FOOTER */
    .report-footer {
      background: #1e293b;
      color: white;
      padding: 16px 40px;
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      gap: 16px;
      align-items: center;
      width: 100%;
      font-size: 10px;
    }
    
    .footer-left {
      text-align: left;
    }
    
    .footer-center {
      text-align: center;
    }
    
    .footer-right {
      text-align: right;
    }
  `;

  return (
    <>
      <style>{contentStyle}</style>
      <div id="report-preview">
        {/* HEADER */}
        <div className="report-header">
          <div className="report-header-left">
            <h1>🌿 FruitGuard AI</h1>
            <p>Fruit Disease Diagnostic Report</p>
          </div>
          <div className="report-header-right">
            <p className="report-id">Report ID: {finalReportId}</p>
            <p>Date: {finalReportDate}</p>
          </div>
        </div>

        <div className="divider"></div>

        {/* MAIN CONTENT */}
        <div className="report-content">
          {/* SECTION 1: SCAN OVERVIEW */}
          <span className="section-title">Scan Overview</span>
          <div className="section scan-overview">
            <div className="scan-overview-left">
              {imageUrl ? (
                <div className="scan-image">
                  <img src={imageUrl} alt="Scanned fruit" />
                </div>
              ) : (
                <div className="scan-image">📸</div>
              )}
              <p className="image-label">Uploaded Image</p>
            </div>

            <div className="scan-metrics">
              <div className="metric-row">
                <span className="label">Fruit</span>
                <span className="value">{fruit}</span>
              </div>
              <div className="metric-row">
                <span className="label">Condition</span>
                <span className="value">{disease}</span>
              </div>
              <div className="metric-row">
                <span className="label">Severity</span>
                <span className="value">
                  {severity === 'Early' ? '🟢' : severity === 'Moderate' ? '🟡' : '🔴'} {severity} Stage
                </span>
              </div>
              <div className="metric-row">
                <span className="label">Confidence</span>
                <span className="value">{(confidence * 100).toFixed(2)}%</span>
              </div>
              <div className="metric-row">
                <span className="label">Ripeness</span>
                <span className="value">{ripeness}</span>
              </div>
              <div className="metric-row">
                <span className="label">Market Grade</span>
                <span className="value">{marketGrade}</span>
              </div>
              <div className="metric-row">
                <span className="label">Shelf Life</span>
                <span className="value">{shelfLife}</span>
              </div>
            </div>
          </div>

          <div className="divider" style={{ margin: '32px 0' }}></div>

          {/* SECTION 2: DISEASE ANALYSIS */}
          <span className="section-title">Disease Analysis</span>
          <div className="disease-analysis">
            <div className="analysis-column">
              <div>
                <p className="analysis-item-label">Causal Agent</p>
                <p className="analysis-item-value">{causalAgent}</p>
              </div>
              <div>
                <p className="analysis-item-label">Disease Type</p>
                <p className="analysis-item-value">{diseaseType}</p>
              </div>
            </div>

            <div className="analysis-column">
              <div>
                <p className="analysis-item-label">Secondary Detection</p>
                <div className="badge-secondary">{secondaryDetection}</div>
              </div>
              <div>
                <p className="analysis-item-label">Uncertainty Score</p>
                <p className="analysis-item-value">{uncertaintyScore}</p>
              </div>
            </div>
          </div>

          <div className="divider" style={{ margin: '32px 0' }}></div>

          {/* SECTION 3: TREATMENT PROTOCOL */}
          <span className="section-title">Recommended Treatment Protocol</span>
          <div className="treatment-protocol">
            <div className="treatment-item">
              <p className="treatment-item-title">Recommended Treatment</p>
              <p className="treatment-item-content bold">{treatment}</p>
            </div>
            <div className="treatment-item">
              <p className="treatment-item-title">Why It Works</p>
              <p className="treatment-item-content">{description}</p>
            </div>
            <div className="treatment-item">
              <p className="treatment-item-title">Carbon Impact</p>
              <p className="treatment-item-content">🌿 Medium Environmental Impact</p>
            </div>
            <div className="treatment-item">
              <p className="treatment-item-title">Organic Alternative</p>
              <p className="treatment-item-content">
                Neem oil spray + copper-based fungicide (for fungal diseases)
              </p>
            </div>
          </div>

          <div className="divider" style={{ margin: '32px 0' }}></div>

          {/* SECTION 4: RISK FORECAST */}
          <span className="section-title">7-Day Disease Spread Risk</span>
          <div className="risk-forecast">
            <div className="risk-labels">
              <span>LOW</span>
              <span>MODERATE</span>
              <span>HIGH</span>
            </div>
            <div className="risk-bar-container">
              <div className="risk-indicator" style={{ left: `${riskPosition}%` }}></div>
            </div>
            <p className="risk-text">
              {severity === 'Severe'
                ? 'High spread risk. Humidity forecast 74% over next 3 days. Apply treatment within 48 hours.'
                : severity === 'Moderate'
                ? 'Moderate spread risk. Humidity forecast 65% over next 3 days. Apply treatment within 72 hours.'
                : 'Low spread risk. Maintain preventive fungicide schedule.'}
            </p>
          </div>

          <div className="divider" style={{ margin: '32px 0' }}></div>

          {/* SECTION 5: RECOMMENDED ACTIONS */}
          <span className="section-title">Recommended Actions</span>
          <div className="recommended-actions">
            <div className="action-checklist">
              <div className="action-item">
                <div className="action-checkbox"></div>
                <span>
                  Apply {disease === 'Rot' ? 'Carbendazim' : 'appropriate fungicide'} spray within 48 hours
                </span>
              </div>
              <div className="action-item">
                <div className="action-checkbox"></div>
                <span>Prune and destroy infected branches or fruits</span>
              </div>
              <div className="action-item">
                <div className="action-checkbox"></div>
                <span>Isolate affected fruits from healthy stock</span>
              </div>
              <div className="action-item">
                <div className="action-checkbox"></div>
                <span>Monitor neighboring fruits for disease spread</span>
              </div>
              <div className="action-item">
                <div className="action-checkbox"></div>
                <span>Re-scan after 7 days to track progression</span>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="divider"></div>
        <div className="report-footer">
          <div className="footer-left">
            Generated by FruitGuard AI — For agricultural use only
          </div>
          <div className="footer-center">Page 1 of 1</div>
          <div className="footer-right">
            © 2026 FruitGuard AI | fruitguard.ai
          </div>
        </div>
      </div>
    </>
  );
}
