#!/bin/bash

# DMS Plus k6 Stress Test Runner
# Usage: ./run.sh [profile] [options]
# Example: ./run.sh development
# Example: ./run.sh staging --out json=results.json

set -e

PROFILE=${1:-development}
PROFILE_FILE="profiles/${PROFILE}.json"

# Check if profile exists
if [ ! -f "$PROFILE_FILE" ]; then
    echo "Error: Profile '$PROFILE' not found at $PROFILE_FILE"
    echo ""
    echo "Available profiles:"
    ls -1 profiles/*.json | sed 's/profiles\//  - /' | sed 's/.json//'
    exit 1
fi

# Extract environment variables from profile
echo "Loading profile: $PROFILE"
echo "Description: $(jq -r '.description' $PROFILE_FILE)"
echo ""

# Build k6 command with environment variables
K6_CMD="k6 run"

# Add environment variables from profile
while IFS="=" read -r key value; do
    if [ ! -z "$key" ]; then
        K6_CMD="$K6_CMD -e $key=$value"
    fi
done < <(jq -r '.env | to_entries | .[] | "\(.key)=\(.value)"' $PROFILE_FILE)

# Add any additional arguments passed to script
shift || true
K6_CMD="$K6_CMD $@ main.js"

echo "Running: $K6_CMD"
echo ""

# Execute k6
eval $K6_CMD
