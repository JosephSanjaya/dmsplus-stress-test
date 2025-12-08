# DMS Plus Backend - k6 Stress Test Suite

Production-ready k6 stress test suite for the DMS Plus backend API, designed to test up to 100,000 concurrent virtual users with comprehensive endpoint coverage.

## Features

- **Modular Design**: Organized by domain (auth, content, payment, user, notifications)
- **Configurable Load**: Environment variable-based configuration
- **Comprehensive Coverage**: Tests all major API endpoints
- **Performance Thresholds**: P95 latency < 500ms, failure rate < 1%
- **Ramping Scenarios**: Gradual ramp-up, peak load, and ramp-down
- **Token Management**: Automatic JWT token caching and refresh

## Prerequisites

- [k6](https://k6.io/docs/getting-started/installation/) installed
- Running DMS Plus backend instance
- Test user credentials configured

## Quick Start

### 1. Basic Test (Local)

```bash
k6 run main.js
```

### 2. Custom Configuration

```bash
# Set target URL and peak users
k6 run \
  -e BASE_URL=http://localhost:3007 \
  -e PEAK_VUS=1000 \
  -e RAMP_DURATION=2m \
  -e PEAK_DURATION=5m \
  -e RAMP_DOWN_DURATION=1m \
  main.js
```

### 3. Test User Configuration

```bash
# Configure test credentials
k6 run \
  -e BASE_URL=http://localhost:3007 \
  -e TEST_EMAIL=test@example.com \
  -e TEST_PASSWORD=testpassword123 \
  main.js
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `BASE_URL` | `http://localhost:3007` | Backend API base URL |
| `PEAK_VUS` | `100000` | Peak concurrent virtual users |
| `RAMP_DURATION` | `10m` | Time to ramp up to peak |
| `PEAK_DURATION` | `30m` | Time to maintain peak load |
| `RAMP_DOWN_DURATION` | `5m` | Time to ramp down to zero |
| `TEST_EMAIL` | `test@example.com` | Test user email |
| `TEST_PASSWORD` | `testpassword123` | Test user password |
| `TEST_PHONE` | `+628123456789` | Test user phone |

## Project Structure

```
dmsplus-stress-test/
├── main.js                 # Main test orchestrator
├── config/
│   └── config.js          # Endpoints and configuration
├── utils/
│   └── auth.js            # Authentication utilities
├── scenarios/
│   ├── auth.js            # Authentication tests
│   ├── content.js         # Content browsing tests
│   ├── payment.js         # Payment and subscription tests
│   ├── user.js            # User management tests
│   ├── notification.js    # Notification tests
│   └── public.js          # Public endpoint tests
└── README.md
```

## Test Scenarios

### Traffic Distribution

- **30%** - Authentication flows (login, social auth, password reset)
- **30%** - Content browsing (videos, banners, search, playlists)
- **15%** - User operations (profile, badges, refresh)
- **10%** - Payment operations (methods, packages, orders)
- **15%** - Notification operations (history, registration)

### Covered Endpoints

#### Authentication
- Login (email/password)
- Social login (Google/Apple)
- OTP verification and resend
- Password reset flow

#### Content
- Home sections
- Banners (all types)
- Short videos
- Search
- Video details
- Playlists
- Articles
- Special buy/rent videos

#### Payment
- Payment methods
- Subscription packages
- Orders (all and pending)
- Vouchers
- Video purchase/rental
- QRIS payment

#### User
- Profile view/update
- User data refresh
- Badges
- Password change

#### Notifications
- Notification history
- FCM token registration
- Mark as read (single/all)
- Click tracking

#### Public
- Health check
- Version info
- Settings
- Deeplinks

## Performance Thresholds

The test enforces the following thresholds:

- **P95 Latency**: < 500ms (95th percentile of request duration)
- **Error Rate**: < 1% (HTTP errors and failed requests)
- **Minimum Throughput**: > 100 requests/second

If any threshold is breached, the test will be marked as failed.

## Load Profile

### Default Configuration (100K CCU)

```
Stage 1: Ramp Up    (10 minutes)  →  0 to 100,000 VUs
Stage 2: Peak Load  (30 minutes)  →  100,000 VUs sustained
Stage 3: Ramp Down  (5 minutes)   →  100,000 to 0 VUs
```

### Recommended Configurations

#### Small Test (Development)
```bash
k6 run -e PEAK_VUS=100 -e RAMP_DURATION=30s -e PEAK_DURATION=2m main.js
```

#### Medium Test (Staging)
```bash
k6 run -e PEAK_VUS=5000 -e RAMP_DURATION=3m -e PEAK_DURATION=10m main.js
```

#### Large Test (Production Simulation)
```bash
k6 run -e PEAK_VUS=50000 -e RAMP_DURATION=8m -e PEAK_DURATION=20m main.js
```

#### Full Scale Test (Peak Capacity)
```bash
k6 run -e PEAK_VUS=100000 -e RAMP_DURATION=10m -e PEAK_DURATION=30m main.js
```

## Distributed Execution

For large-scale tests (>10K VUs), use k6 Cloud or distributed execution:

### k6 Cloud

```bash
k6 cloud main.js
```

### Distributed with k6 Operator (Kubernetes)

```yaml
apiVersion: k6.io/v1alpha1
kind: TestRun
metadata:
  name: dmsplus-stress-test
spec:
  parallelism: 10
  script:
    configMap:
      name: k6-test
      file: main.js
  runner:
    env:
      - name: BASE_URL
        value: "https://api.dmsplus.com"
      - name: PEAK_VUS
        value: "100000"
```

## 📊 Reports and Monitoring

### Automatic HTML Report Generation

After each test run, a comprehensive HTML report with interactive charts is automatically generated in the `reports/` directory.

**Report includes:**
- ✅ Test summary and status (PASS/FAIL)
- 📈 Response time distribution chart
- 🎯 Request distribution by scenario (pie chart)
- 📊 Key performance metrics (avg, p95, p99, error rate)
- ✅ Threshold results table
- 📅 Test metadata and timestamps

**Report location:**
```
reports/summary-YYYY-MM-DDTHH-MM-SS.html
reports/summary-YYYY-MM-DDTHH-MM-SS.json
```

**Open report:**
```bash
# Linux/macOS
open reports/summary-*.html

# Windows
start reports/summary-*.html
```

### Real-time Metrics

k6 provides real-time metrics during test execution:

```
✓ http_req_duration..............: avg=245ms  p(95)=450ms
✓ http_req_failed................: 0.23%
✓ http_reqs......................: 125000/s
✓ vus............................: 50000
```

### Additional Output Options

#### InfluxDB + Grafana
```bash
k6 run --out influxdb=http://localhost:8086/k6 main.js
```

#### CSV Output
```bash
k6 run --out csv=results.csv main.js
```

#### k6 Cloud
```bash
k6 cloud main.js
```

## Troubleshooting

### Authentication Errors

If you see authentication failures (0% success rate), run the diagnostic tool:

```bash
# Using npm
npm run diagnose

# Or directly with k6
k6 run test-connection.js

# With custom configuration
k6 run -e BASE_URL=https://server.dmsplus.info -e TEST_EMAIL=your@email.com -e TEST_PASSWORD=yourpass test-connection.js
```

The diagnostic tool will show:
- Backend connectivity status
- Exact HTTP responses
- Detailed error messages
- Authentication flow details

### Enhanced Error Logging

The stress test now includes detailed error logging for authentication failures:

```
[AUTH] Attempting login to: http://localhost:3007/api/login
[AUTH] Using credentials - Email: test@example.com
[AUTH] Response status: 401
[AUTH] Response body: {"success":false,"message":"Invalid credentials"}
[AUTH ERROR] Login failed with status 401
```

### Common Issues

1. **Backend not running**: Start with `make run-staging` from main project directory
2. **Wrong credentials**: Create `.env` file with correct TEST_EMAIL and TEST_PASSWORD
3. **Wrong BASE_URL**: Verify BASE_URL points to running backend
4. **Test user doesn't exist**: Create test user in database

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for detailed troubleshooting guide.

## Documentation

- [QUICKSTART.md](QUICKSTART.md) - Step-by-step getting started guide
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) - Detailed troubleshooting guide
- [ARCHITECTURE.md](ARCHITECTURE.md) - System architecture and design
- [REPORTS.md](REPORTS.md) - Understanding test reports
- [CHECKLIST.md](CHECKLIST.md) - Pre-flight checklist
