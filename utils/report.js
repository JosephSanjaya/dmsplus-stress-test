import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';

/**
 * Generate HTML report with charts
 * This function creates a comprehensive HTML report with:
 * - Summary statistics
 * - Performance charts
 * - Threshold results
 * - Request breakdown by scenario
 */
export function generateHTMLReport(data) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const testDuration = data.state.testRunDurationMs / 1000;
  
  // Calculate pass/fail status
  const thresholdsPassed = Object.values(data.metrics)
    .filter(m => m.thresholds)
    .every(m => Object.values(m.thresholds).every(t => t.ok));
  
  const status = thresholdsPassed ? 'PASSED' : 'FAILED';
  const statusColor = thresholdsPassed ? '#10b981' : '#ef4444';
  
  // Extract key metrics
  const metrics = {
    http_reqs: data.metrics.http_reqs?.values?.count || 0,
    http_req_duration: data.metrics.http_req_duration?.values || {},
    http_req_failed: data.metrics.http_req_failed?.values || {},
    vus: data.metrics.vus?.values || {},
    iterations: data.metrics.iterations?.values?.count || 0,
  };
  
  // Calculate throughput
  const throughput = (metrics.http_reqs / testDuration).toFixed(2);
  
  // Get scenario breakdown
  const scenarios = {};
  for (const [key, metric] of Object.entries(data.metrics)) {
    const match = key.match(/http_reqs{.*name:(\w+).*}/);
    if (match) {
      const scenarioName = match[1];
      scenarios[scenarioName] = (scenarios[scenarioName] || 0) + (metric.values?.count || 0);
    }
  }
  
  // Generate chart data
  const scenarioLabels = Object.keys(scenarios);
  const scenarioData = Object.values(scenarios);
  
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>k6 Load Test Report - ${timestamp}</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 20px;
            color: #333;
        }
        
        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            overflow: hidden;
        }
        
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px;
            text-align: center;
        }
        
        .header h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
            font-weight: 700;
        }
        
        .header .subtitle {
            font-size: 1.2em;
            opacity: 0.9;
        }
        
        .status-badge {
            display: inline-block;
            padding: 12px 30px;
            background: ${statusColor};
            color: white;
            border-radius: 50px;
            font-weight: bold;
            font-size: 1.3em;
            margin-top: 20px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        }
        
        .content {
            padding: 40px;
        }
        
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        
        .metric-card {
            background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
            padding: 25px;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            transition: transform 0.2s;
        }
        
        .metric-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 8px 12px rgba(0,0,0,0.15);
        }
        
        .metric-card .label {
            font-size: 0.9em;
            color: #666;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 10px;
            font-weight: 600;
        }
        
        .metric-card .value {
            font-size: 2.5em;
            font-weight: bold;
            color: #667eea;
        }
        
        .metric-card .unit {
            font-size: 0.5em;
            color: #888;
            margin-left: 5px;
        }
        
        .section {
            margin-bottom: 40px;
        }
        
        .section h2 {
            font-size: 1.8em;
            margin-bottom: 20px;
            color: #667eea;
            border-bottom: 3px solid #667eea;
            padding-bottom: 10px;
        }
        
        .chart-container {
            position: relative;
            height: 400px;
            margin-bottom: 30px;
            background: #f9fafb;
            padding: 20px;
            border-radius: 12px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }
        
        .thresholds-table {
            width: 100%;
            border-collapse: collapse;
            background: white;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }
        
        .thresholds-table th {
            background: #667eea;
            color: white;
            padding: 15px;
            text-align: left;
            font-weight: 600;
        }
        
        .thresholds-table td {
            padding: 15px;
            border-bottom: 1px solid #e5e7eb;
        }
        
        .thresholds-table tr:last-child td {
            border-bottom: none;
        }
        
        .thresholds-table tr:hover {
            background: #f9fafb;
        }
        
        .pass {
            color: #10b981;
            font-weight: bold;
        }
        
        .fail {
            color: #ef4444;
            font-weight: bold;
        }
        
        .footer {
            background: #f9fafb;
            padding: 30px;
            text-align: center;
            color: #666;
            border-top: 1px solid #e5e7eb;
        }
        
        .footer p {
            margin: 5px 0;
        }
        
        .info-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        
        .info-card {
            background: #f9fafb;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #667eea;
        }
        
        .info-card .info-label {
            font-weight: 600;
            color: #667eea;
            margin-bottom: 5px;
        }
        
        .info-card .info-value {
            color: #333;
            font-size: 1.1em;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚀 k6 Load Test Report</h1>
            <p class="subtitle">DMS Plus Backend Stress Test</p>
            <div class="status-badge">${status}</div>
        </div>
        
        <div class="content">
            <!-- Test Information -->
            <div class="section">
                <h2>📊 Test Information</h2>
                <div class="info-grid">
                    <div class="info-card">
                        <div class="info-label">Test Date</div>
                        <div class="info-value">${new Date().toLocaleString()}</div>
                    </div>
                    <div class="info-card">
                        <div class="info-label">Duration</div>
                        <div class="info-value">${testDuration.toFixed(2)}s</div>
                    </div>
                    <div class="info-card">
                        <div class="info-label">Total Requests</div>
                        <div class="info-value">${metrics.http_reqs.toLocaleString()}</div>
                    </div>
                    <div class="info-card">
                        <div class="info-label">Throughput</div>
                        <div class="info-value">${throughput} req/s</div>
                    </div>
                </div>
            </div>
            
            <!-- Key Metrics -->
            <div class="section">
                <h2>📈 Key Performance Metrics</h2>
                <div class="metrics-grid">
                    <div class="metric-card">
                        <div class="label">Avg Response Time</div>
                        <div class="value">${(metrics.http_req_duration.avg || 0).toFixed(2)}<span class="unit">ms</span></div>
                    </div>
                    <div class="metric-card">
                        <div class="label">P95 Response Time</div>
                        <div class="value">${(metrics.http_req_duration['p(95)'] || 0).toFixed(2)}<span class="unit">ms</span></div>
                    </div>
                    <div class="metric-card">
                        <div class="label">P99 Response Time</div>
                        <div class="value">${(metrics.http_req_duration['p(99)'] || 0).toFixed(2)}<span class="unit">ms</span></div>
                    </div>
                    <div class="metric-card">
                        <div class="label">Error Rate</div>
                        <div class="value">${((metrics.http_req_failed.rate || 0) * 100).toFixed(2)}<span class="unit">%</span></div>
                    </div>
                    <div class="metric-card">
                        <div class="label">Max VUs</div>
                        <div class="value">${Math.round(metrics.vus.max || 0)}</div>
                    </div>
                    <div class="metric-card">
                        <div class="label">Iterations</div>
                        <div class="value">${metrics.iterations.toLocaleString()}</div>
                    </div>
                </div>
            </div>
            
            <!-- Response Time Distribution Chart -->
            <div class="section">
                <h2>⏱️ Response Time Distribution</h2>
                <div class="chart-container">
                    <canvas id="responseTimeChart"></canvas>
                </div>
            </div>
            
            <!-- Scenario Breakdown Chart -->
            ${scenarioLabels.length > 0 ? `
            <div class="section">
                <h2>🎯 Request Distribution by Scenario</h2>
                <div class="chart-container">
                    <canvas id="scenarioChart"></canvas>
                </div>
            </div>
            ` : ''}
            
            <!-- Thresholds -->
            <div class="section">
                <h2>✅ Threshold Results</h2>
                <table class="thresholds-table">
                    <thead>
                        <tr>
                            <th>Metric</th>
                            <th>Threshold</th>
                            <th>Actual Value</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${generateThresholdRows(data.metrics)}
                    </tbody>
                </table>
            </div>
        </div>
        
        <div class="footer">
            <p><strong>Generated by k6</strong></p>
            <p>DMS Plus Backend - Stress Test Suite v1.0.0</p>
            <p>Report generated at ${new Date().toLocaleString()}</p>
        </div>
    </div>
    
    <script>
        // Response Time Distribution Chart
        const responseTimeCtx = document.getElementById('responseTimeChart').getContext('2d');
        new Chart(responseTimeCtx, {
            type: 'bar',
            data: {
                labels: ['Min', 'Avg', 'Median', 'P90', 'P95', 'P99', 'Max'],
                datasets: [{
                    label: 'Response Time (ms)',
                    data: [
                        ${metrics.http_req_duration.min || 0},
                        ${metrics.http_req_duration.avg || 0},
                        ${metrics.http_req_duration.med || 0},
                        ${metrics.http_req_duration['p(90)'] || 0},
                        ${metrics.http_req_duration['p(95)'] || 0},
                        ${metrics.http_req_duration['p(99)'] || 0},
                        ${metrics.http_req_duration.max || 0}
                    ],
                    backgroundColor: [
                        'rgba(102, 126, 234, 0.8)',
                        'rgba(118, 75, 162, 0.8)',
                        'rgba(237, 100, 166, 0.8)',
                        'rgba(255, 154, 158, 0.8)',
                        'rgba(255, 183, 77, 0.8)',
                        'rgba(255, 138, 101, 0.8)',
                        'rgba(239, 68, 68, 0.8)'
                    ],
                    borderColor: [
                        'rgba(102, 126, 234, 1)',
                        'rgba(118, 75, 162, 1)',
                        'rgba(237, 100, 166, 1)',
                        'rgba(255, 154, 158, 1)',
                        'rgba(255, 183, 77, 1)',
                        'rgba(255, 138, 101, 1)',
                        'rgba(239, 68, 68, 1)'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: 'HTTP Request Duration Distribution',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Time (ms)'
                        }
                    }
                }
            }
        });
        
        ${scenarioLabels.length > 0 ? `
        // Scenario Distribution Chart
        const scenarioCtx = document.getElementById('scenarioChart').getContext('2d');
        new Chart(scenarioCtx, {
            type: 'doughnut',
            data: {
                labels: ${JSON.stringify(scenarioLabels)},
                datasets: [{
                    label: 'Requests',
                    data: ${JSON.stringify(scenarioData)},
                    backgroundColor: [
                        'rgba(102, 126, 234, 0.8)',
                        'rgba(118, 75, 162, 0.8)',
                        'rgba(237, 100, 166, 0.8)',
                        'rgba(255, 154, 158, 0.8)',
                        'rgba(255, 183, 77, 0.8)',
                        'rgba(16, 185, 129, 0.8)'
                    ],
                    borderColor: [
                        'rgba(102, 126, 234, 1)',
                        'rgba(118, 75, 162, 1)',
                        'rgba(237, 100, 166, 1)',
                        'rgba(255, 154, 158, 1)',
                        'rgba(255, 183, 77, 1)',
                        'rgba(16, 185, 129, 1)'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            font: {
                                size: 14
                            }
                        }
                    },
                    title: {
                        display: true,
                        text: 'Traffic Distribution by Scenario',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    }
                }
            }
        });
        ` : ''}
    </script>
</body>
</html>`;
  
  return html;
}

/**
 * Generate threshold table rows
 */
function generateThresholdRows(metrics) {
  let rows = '';
  
  for (const [metricName, metric] of Object.entries(metrics)) {
    if (metric.thresholds) {
      for (const [thresholdName, threshold] of Object.entries(metric.thresholds)) {
        const status = threshold.ok ? 'PASS' : 'FAIL';
        const statusClass = threshold.ok ? 'pass' : 'fail';
        
        // Get actual value
        let actualValue = 'N/A';
        if (metricName === 'http_req_duration' && metric.values) {
          if (thresholdName.includes('p(95)')) {
            actualValue = `${metric.values['p(95)'].toFixed(2)}ms`;
          } else if (thresholdName.includes('p(99)')) {
            actualValue = `${metric.values['p(99)'].toFixed(2)}ms`;
          }
        } else if (metricName === 'http_req_failed' && metric.values) {
          actualValue = `${(metric.values.rate * 100).toFixed(2)}%`;
        } else if (metricName === 'http_reqs' && metric.values) {
          actualValue = `${metric.values.rate.toFixed(2)} req/s`;
        }
        
        rows += `
                        <tr>
                            <td><strong>${metricName}</strong></td>
                            <td><code>${thresholdName}</code></td>
                            <td>${actualValue}</td>
                            <td class="${statusClass}">● ${status}</td>
                        </tr>`;
      }
    }
  }
  
  return rows || '<tr><td colspan="4">No thresholds defined</td></tr>';
}
