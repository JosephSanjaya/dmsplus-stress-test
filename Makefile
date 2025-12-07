.PHONY: help test test-local test-staging test-production test-full-scale test-simple clean report-open report-list report-clean

# Default target
help:
	@echo "DMS Plus k6 Stress Test Suite"
	@echo ""
	@echo "Available targets:"
	@echo "  make test-simple         - Run simple health check test"
	@echo "  make test-local          - Run local development test (100 VUs)"
	@echo "  make test-staging-quick  - Run staging quick test (10 VUs, 3 min)"
	@echo "  make test-staging        - Run staging test (5,000 VUs)"
	@echo "  make test-production     - Run production test (50,000 VUs)"
	@echo "  make test-full-scale     - Run full scale test (100,000 VUs)"
	@echo "  make report-open         - Open latest HTML report"
	@echo "  make report-list         - List all reports"
	@echo "  make report-clean        - Delete all reports"
	@echo "  make clean               - Clean test output files"
	@echo ""
	@echo "Environment variables:"
	@echo "  BASE_URL              - Backend API URL (default: http://localhost:3007)"
	@echo "  TEST_EMAIL            - Test user email"
	@echo "  TEST_PASSWORD         - Test user password"

# Simple test
test-simple:
	@echo "Running simple test..."
	k6 run examples/simple-test.js

# Local development test
test-local:
	@echo "Running local development test (100 VUs)..."
	k6 run \
		-e BASE_URL=$${BASE_URL:-http://localhost:3007} \
		-e PEAK_VUS=100 \
		-e RAMP_DURATION=30s \
		-e PEAK_DURATION=2m \
		-e RAMP_DOWN_DURATION=30s \
		-e TEST_EMAIL=$${TEST_EMAIL:-test@example.com} \
		-e TEST_PASSWORD=$${TEST_PASSWORD:-testpassword123} \
		main.js

# Staging test
test-staging:
	@echo "Running staging test (5,000 VUs)..."
	k6 run \
		-e BASE_URL=$${BASE_URL:-https://staging-api.dmsplus.com} \
		-e PEAK_VUS=5000 \
		-e RAMP_DURATION=3m \
		-e PEAK_DURATION=10m \
		-e RAMP_DOWN_DURATION=2m \
		-e TEST_EMAIL=$${TEST_EMAIL:-test@example.com} \
		-e TEST_PASSWORD=$${TEST_PASSWORD:-testpassword123} \
		main.js

# Production test
test-production:
	@echo "Running production test (50,000 VUs)..."
	@echo "WARNING: This will generate significant load!"
	@read -p "Continue? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		k6 run \
			-e BASE_URL=$${BASE_URL:-https://api.dmsplus.com} \
			-e PEAK_VUS=50000 \
			-e RAMP_DURATION=8m \
			-e PEAK_DURATION=20m \
			-e RAMP_DOWN_DURATION=5m \
			-e TEST_EMAIL=$${TEST_EMAIL:-test@example.com} \
			-e TEST_PASSWORD=$${TEST_PASSWORD:-testpassword123} \
			main.js; \
	fi

# Full scale test
test-full-scale:
	@echo "Running FULL SCALE test (100,000 VUs)..."
	@echo "WARNING: This will generate EXTREME load!"
	@echo "Ensure you have:"
	@echo "  - Distributed k6 setup (k6 Cloud or Kubernetes)"
	@echo "  - Backend infrastructure scaled appropriately"
	@echo "  - Monitoring in place"
	@read -p "Continue? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		k6 run \
			-e BASE_URL=$${BASE_URL:-https://api.dmsplus.com} \
			-e PEAK_VUS=100000 \
			-e RAMP_DURATION=10m \
			-e PEAK_DURATION=30m \
			-e RAMP_DOWN_DURATION=5m \
			-e TEST_EMAIL=$${TEST_EMAIL:-test@example.com} \
			-e TEST_PASSWORD=$${TEST_PASSWORD:-testpassword123} \
			main.js; \
	fi

# Staging quick test (10 VUs)
test-staging-quick:
	@echo "Running staging quick test (10 VUs)..."
	k6 run \
		-e BASE_URL=$${BASE_URL:-https://staging-api.dmsplus.com} \
		-e TEST_EMAIL=$${TEST_EMAIL:-test@example.com} \
		-e TEST_PASSWORD=$${TEST_PASSWORD:-testpassword123} \
		test-staging-quick.js

# Default test (alias for test-local)
test: test-local

# Open latest HTML report
report-open:
	@echo "Opening latest report..."
	@latest=$$(ls -t reports/*.html 2>/dev/null | head -1); \
	if [ -n "$$latest" ]; then \
		open "$$latest" 2>/dev/null || xdg-open "$$latest" 2>/dev/null || echo "Please open $$latest manually"; \
	else \
		echo "No reports found. Run a test first."; \
	fi

# List all reports
report-list:
	@echo "Available reports:"
	@ls -lh reports/*.html 2>/dev/null || echo "No reports found"

# Clean reports
report-clean:
	@echo "Cleaning reports..."
	@rm -f reports/*.html reports/*.json 2>/dev/null || true
	@echo "Reports cleaned."

# Clean output files
clean:
	@echo "Cleaning test output files..."
	rm -f *.json *.csv *.log
	@echo "Clean complete."
