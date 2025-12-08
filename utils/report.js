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
  
  // Extract capacity zone metrics
  const capacityZones = {
    easy: data.metrics.capacity_zone_easy?.values?.rate || 0,
    warning: data.metrics.capacity_zone_warning?.values?.rate || 0,
    danger: data.metrics.capacity_zone_danger?.values?.rate || 0,
  };
  
  // Determine overall capacity status
  let capacityStatus = 'UNKNOWN';
  let capacityColor = '#6b7280';
  let capacityIcon = '❓';
  
  if (capacityZones.easy > 0.7) {
    capacityStatus = 'EASY ZONE';
    capacityColor = '#10b981';
    capacityIcon = '✅';
  } else if (capacityZones.warning > 0.3 || (capacityZones.easy > 0.3 && capacityZones.easy <= 0.7)) {
    capacityStatus = 'WARNING ZONE';
    capacityColor = '#f59e0b';
    capacityIcon = '⚠️';
  } else if (capacityZones.danger > 0.3) {
    capacityStatus = 'DANGER ZONE';
    capacityColor = '#ef4444';
    capacityIcon = '🔴';
  }
  
  const maxVUs = Math.round(metrics.vus.max || 0);
  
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
            <div class="status-badge" style="background: ${capacityColor}; margin-left: 10px;">${capacityIcon} ${capacityStatus}</div>
            <p style="margin-top: 15px; font-size: 0.9em; opacity: 0.9;">Max CCU Tested: ${maxVUs.toLocaleString()}</p>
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
            
            <!-- Capacity Zone Analysis -->
            <div class="section">
                <h2>🎯 Capacity Zone Analysis</h2>
                <div class="info-card" style="border-left: 4px solid ${capacityColor}; margin-bottom: 20px;">
                    <div class="info-label" style="color: ${capacityColor}; font-size: 1.2em;">${capacityIcon} System Status: ${capacityStatus}</div>
                    <p style="margin-top: 10px; color: #666;">
                        ${capacityStatus === 'EASY ZONE' ? 
                          'System is performing excellently with fast response times and minimal errors. Current load is well within capacity.' :
                          capacityStatus === 'WARNING ZONE' ?
                          'System is under stress with slower response times or occasional errors. Approaching capacity limits.' :
                          capacityStatus === 'DANGER ZONE' ?
                          'System is overloaded with slow response times and/or frequent errors. Exceeding safe capacity.' :
                          'Capacity status could not be determined from test metrics.'}
                    </p>
                </div>
                <div class="metrics-grid" style="grid-template-columns: repeat(3, 1fr);">
                    <div class="metric-card" style="background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);">
                        <div class="label" style="color: #065f46;">✅ Easy Zone</div>
                        <div class="value" style="color: #10b981;">${(capacityZones.easy * 100).toFixed(1)}<span class="unit">%</span></div>
                        <p style="font-size: 0.8em; color: #065f46; margin-top: 5px;">Response < 300ms, No errors</p>
                    </div>
                    <div class="metric-card" style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);">
                        <div class="label" style="color: #92400e;">⚠️ Warning Zone</div>
                        <div class="value" style="color: #f59e0b;">${(capacityZones.warning * 100).toFixed(1)}<span class="unit">%</span></div>
                        <p style="font-size: 0.8em; color: #92400e; margin-top: 5px;">Response 300-800ms, Some errors</p>
                    </div>
                    <div class="metric-card" style="background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);">
                        <div class="label" style="color: #991b1b;">🔴 Danger Zone</div>
                        <div class="value" style="color: #ef4444;">${(capacityZones.danger * 100).toFixed(1)}<span class="unit">%</span></div>
                        <p style="font-size: 0.8em; color: #991b1b; margin-top: 5px;">Response > 800ms, Frequent errors</p>
                    </div>
                </div>
                <div class="chart-container">
                    <canvas id="capacityZoneChart"></canvas>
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
            
            <!-- Endpoint Performance -->
            <div class="section">
                <h2>🎯 Endpoint Performance</h2>
                ${generateEndpointPerformance(data)}
            </div>
            
            <!-- Check Results -->
            <div class="section">
                <h2>✓ Check Results</h2>
                ${generateCheckResults(data)}
            </div>
            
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
            
            <!-- Error Summary -->
            ${generateErrorSummary(data)}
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
        
        // Capacity Zone Chart
        const capacityZoneCtx = document.getElementById('capacityZoneChart').getContext('2d');
        new Chart(capacityZoneCtx, {
            type: 'doughnut',
            data: {
                labels: ['✅ Easy Zone', '⚠️ Warning Zone', '🔴 Danger Zone'],
                datasets: [{
                    label: 'Capacity Distribution',
                    data: [
                        ${(capacityZones.easy * 100).toFixed(2)},
                        ${(capacityZones.warning * 100).toFixed(2)},
                        ${(capacityZones.danger * 100).toFixed(2)}
                    ],
                    backgroundColor: [
                        'rgba(16, 185, 129, 0.8)',
                        'rgba(245, 158, 11, 0.8)',
                        'rgba(239, 68, 68, 0.8)'
                    ],
                    borderColor: [
                        'rgba(16, 185, 129, 1)',
                        'rgba(245, 158, 11, 1)',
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
                        position: 'bottom',
                        labels: {
                            font: {
                                size: 14
                            }
                        }
                    },
                    title: {
                        display: true,
                        text: 'System Capacity Distribution',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                return label + ': ' + value.toFixed(1) + '%';
                            }
                        }
                    }
                }
            }
        });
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
        
        // Get actual value based on metric type and threshold
        let actualValue = 'N/A';
        if (metric.values) {
          // Handle percentile thresholds (p(95), p(99), etc.)
          if (thresholdName.includes('p(95)') && metric.values['p(95)'] !== undefined) {
            actualValue = `${metric.values['p(95)'].toFixed(2)}ms`;
          } else if (thresholdName.includes('p(99)') && metric.values['p(99)'] !== undefined) {
            actualValue = `${metric.values['p(99)'].toFixed(2)}ms`;
          } else if (thresholdName.includes('p(90)') && metric.values['p(90)'] !== undefined) {
            actualValue = `${metric.values['p(90)'].toFixed(2)}ms`;
          }
          // Handle rate thresholds (for Rate metrics like api_success_rate, http_req_failed)
          else if (thresholdName.includes('rate') && metric.values.rate !== undefined) {
            actualValue = `${(metric.values.rate * 100).toFixed(2)}%`;
          }
          // Handle count thresholds
          else if (thresholdName.includes('count') && metric.values.count !== undefined) {
            actualValue = `${metric.values.count}`;
          }
          // Handle avg thresholds
          else if (thresholdName.includes('avg') && metric.values.avg !== undefined) {
            actualValue = `${metric.values.avg.toFixed(2)}ms`;
          }
          // Handle min/max thresholds
          else if (thresholdName.includes('min') && metric.values.min !== undefined) {
            actualValue = `${metric.values.min.toFixed(2)}ms`;
          } else if (thresholdName.includes('max') && metric.values.max !== undefined) {
            actualValue = `${metric.values.max.toFixed(2)}ms`;
          }
          // Handle value thresholds (for Gauge metrics)
          else if (metric.values.value !== undefined) {
            actualValue = `${metric.values.value.toFixed(2)}`;
          }
          // Fallback: try to show avg for Trend metrics
          else if (metric.values.avg !== undefined) {
            actualValue = `${metric.values.avg.toFixed(2)}ms (avg)`;
          }
          // Fallback: try to show rate for Rate metrics
          else if (metric.values.rate !== undefined) {
            actualValue = `${(metric.values.rate * 100).toFixed(2)}%`;
          }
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

/**
 * Generate endpoint performance breakdown
 */
function generateEndpointPerformance(data) {
  const endpoints = [];
  
  // Extract endpoint metrics from http_req_duration with tags
  for (const [key, metric] of Object.entries(data.metrics)) {
    const match = key.match(/http_req_duration{.*name:(\w+).*}/);
    if (match && metric.values) {
      endpoints.push({
        name: match[1],
        avg: metric.values.avg || 0,
        min: metric.values.min || 0,
        max: metric.values.max || 0,
        p95: metric.values['p(95)'] || 0,
        count: data.metrics[`http_reqs{name:${match[1]}}`]?.values?.count || 0
      });
    }
  }
  
  // If no tagged endpoints, show category-level metrics instead
  if (endpoints.length === 0) {
    const categories = [
      { name: 'Authentication', metric: 'auth_response_time' },
      { name: 'Content', metric: 'content_response_time' },
      { name: 'User', metric: 'user_response_time' },
      { name: 'Payment', metric: 'payment_response_time' },
      { name: 'Streaming', metric: 'streaming_response_time' },
      { name: 'Notification', metric: 'notification_response_time' }
    ];
    
    for (const cat of categories) {
      const metric = data.metrics[cat.metric];
      if (metric && metric.values) {
        endpoints.push({
          name: cat.name,
          avg: metric.values.avg || 0,
          min: metric.values.min || 0,
          max: metric.values.max || 0,
          p95: metric.values['p(95)'] || 0,
          count: 0
        });
      }
    }
  }
  
  if (endpoints.length === 0) {
    return '<p>No endpoint-specific metrics available</p>';
  }
  
  // Sort by average response time
  endpoints.sort((a, b) => b.avg - a.avg);
  
  const slowest = endpoints.slice(0, Math.min(5, endpoints.length));
  const fastest = endpoints.slice(-Math.min(5, endpoints.length)).reverse();
  
  return `
    <div class="info-grid">
      <div class="info-card">
        <div class="info-label">🐢 Slowest Endpoints</div>
        <table class="thresholds-table" style="margin-top: 10px;">
          <thead>
            <tr>
              <th>Endpoint</th>
              <th>Avg</th>
              <th>P95</th>
              <th>Max</th>
            </tr>
          </thead>
          <tbody>
            ${slowest.map(e => `
              <tr>
                <td><strong>${e.name}</strong></td>
                <td>${e.avg.toFixed(2)}ms</td>
                <td>${e.p95.toFixed(2)}ms</td>
                <td>${e.max.toFixed(2)}ms</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      
      <div class="info-card">
        <div class="info-label">🚀 Fastest Endpoints</div>
        <table class="thresholds-table" style="margin-top: 10px;">
          <thead>
            <tr>
              <th>Endpoint</th>
              <th>Avg</th>
              <th>P95</th>
              <th>Min</th>
            </tr>
          </thead>
          <tbody>
            ${fastest.map(e => `
              <tr>
                <td><strong>${e.name}</strong></td>
                <td>${e.avg.toFixed(2)}ms</td>
                <td>${e.p95.toFixed(2)}ms</td>
                <td>${e.min.toFixed(2)}ms</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

/**
 * Generate check results summary
 */
function generateCheckResults(data) {
  if (!data.root_group) {
    return '<p>No check results available</p>';
  }
  
  // Collect checks from root and all groups recursively
  const checks = [];
  
  function collectChecks(group) {
    if (group.checks) {
      checks.push(...group.checks);
    }
    if (group.groups) {
      group.groups.forEach(g => collectChecks(g));
    }
  }
  
  collectChecks(data.root_group);
  
  if (checks.length === 0) {
    return '<p>No check results available</p>';
  }
  
  const totalChecks = checks.length;
  const passedChecks = checks.filter(c => c.fails === 0).length;
  const failedChecks = checks.filter(c => c.fails > 0);
  
  let html = `
    <div class="metrics-grid" style="grid-template-columns: repeat(3, 1fr); margin-bottom: 20px;">
      <div class="metric-card">
        <div class="label">Total Checks</div>
        <div class="value">${totalChecks}</div>
      </div>
      <div class="metric-card">
        <div class="label">Passed</div>
        <div class="value" style="color: #10b981;">${passedChecks}</div>
      </div>
      <div class="metric-card">
        <div class="label">Failed</div>
        <div class="value" style="color: #ef4444;">${failedChecks.length}</div>
      </div>
    </div>
  `;
  
  if (failedChecks.length > 0) {
    html += `
      <div class="info-card" style="border-left-color: #ef4444;">
        <div class="info-label" style="color: #ef4444;">❌ Failed Checks</div>
        <table class="thresholds-table" style="margin-top: 10px;">
          <thead>
            <tr>
              <th>Check Name</th>
              <th>Passes</th>
              <th>Fails</th>
              <th>Success Rate</th>
            </tr>
          </thead>
          <tbody>
            ${failedChecks.map(c => {
              const total = c.passes + c.fails;
              const rate = ((c.passes / total) * 100).toFixed(2);
              return `
                <tr>
                  <td><strong>${c.name}</strong></td>
                  <td class="pass">${c.passes}</td>
                  <td class="fail">${c.fails}</td>
                  <td>${rate}%</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  } else {
    html += `
      <div class="info-card" style="border-left-color: #10b981;">
        <div class="info-label" style="color: #10b981;">✅ All Checks Passed!</div>
        <p style="margin-top: 10px;">All ${totalChecks} checks passed successfully.</p>
      </div>
    `;
  }
  
  return html;
}

/**
 * Generate error summary
 */
function generateErrorSummary(data) {
  const failedRate = data.metrics.http_req_failed?.values?.rate || 0;
  const failedCount = data.metrics.http_req_failed?.values?.passes || 0;
  const totalRequests = data.metrics.http_reqs?.values?.count || 0;
  
  if (failedCount === 0) {
    return `
      <div class="section">
        <h2>✅ Error Summary</h2>
        <div class="info-card" style="border-left-color: #10b981;">
          <div class="info-label" style="color: #10b981;">No Errors Detected</div>
          <p style="margin-top: 10px;">All ${totalRequests.toLocaleString()} requests completed successfully!</p>
        </div>
      </div>
    `;
  }
  
  // Extract failed requests by endpoint
  const failedEndpoints = [];
  for (const [key, metric] of Object.entries(data.metrics)) {
    const match = key.match(/http_req_failed{.*name:(\w+).*}/);
    if (match && metric.values && metric.values.passes > 0) {
      const endpointName = match[1];
      const failCount = metric.values.passes;
      const totalCount = data.metrics[`http_reqs{name:${endpointName}}`]?.values?.count || 0;
      const errorRate = totalCount > 0 ? ((failCount / totalCount) * 100).toFixed(2) : 0;
      
      failedEndpoints.push({
        name: endpointName,
        failures: failCount,
        total: totalCount,
        rate: errorRate
      });
    }
  }
  
  failedEndpoints.sort((a, b) => b.failures - a.failures);
  
  return `
    <div class="section">
      <h2>⚠️ Error Summary</h2>
      <div class="metrics-grid" style="grid-template-columns: repeat(3, 1fr); margin-bottom: 20px;">
        <div class="metric-card">
          <div class="label">Total Errors</div>
          <div class="value" style="color: #ef4444;">${failedCount}</div>
        </div>
        <div class="metric-card">
          <div class="label">Error Rate</div>
          <div class="value" style="color: #ef4444;">${(failedRate * 100).toFixed(2)}<span class="unit">%</span></div>
        </div>
        <div class="metric-card">
          <div class="label">Successful Requests</div>
          <div class="value" style="color: #10b981;">${(totalRequests - failedCount).toLocaleString()}</div>
        </div>
      </div>
      
      ${failedEndpoints.length > 0 ? `
        <div class="info-card" style="border-left-color: #ef4444;">
          <div class="info-label" style="color: #ef4444;">Endpoints with Errors</div>
          <table class="thresholds-table" style="margin-top: 10px;">
            <thead>
              <tr>
                <th>Endpoint</th>
                <th>Failures</th>
                <th>Total Requests</th>
                <th>Error Rate</th>
              </tr>
            </thead>
            <tbody>
              ${failedEndpoints.map(e => `
                <tr>
                  <td><strong>${e.name}</strong></td>
                  <td class="fail">${e.failures}</td>
                  <td>${e.total}</td>
                  <td class="fail">${e.rate}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}
    </div>
  `;
}
