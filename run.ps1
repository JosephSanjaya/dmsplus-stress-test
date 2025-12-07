# DMS Plus k6 Stress Test Runner (PowerShell)
# Usage: .\run.ps1 [profile] [options]
# Example: .\run.ps1 development
# Example: .\run.ps1 staging --out json=results.json

param(
    [string]$Profile = "development",
    [Parameter(ValueFromRemainingArguments=$true)]
    [string[]]$AdditionalArgs
)

$ProfileFile = "profiles\$Profile.json"

# Check if profile exists
if (-not (Test-Path $ProfileFile)) {
    Write-Host "Error: Profile '$Profile' not found at $ProfileFile" -ForegroundColor Red
    Write-Host ""
    Write-Host "Available profiles:"
    Get-ChildItem "profiles\*.json" | ForEach-Object { Write-Host "  - $($_.BaseName)" }
    exit 1
}

# Load profile
$ProfileData = Get-Content $ProfileFile | ConvertFrom-Json

Write-Host "Loading profile: $Profile" -ForegroundColor Green
Write-Host "Description: $($ProfileData.description)"
Write-Host ""

# Set environment variables
$ProfileData.env.PSObject.Properties | ForEach-Object {
    Set-Item -Path "env:$($_.Name)" -Value $_.Value
}

# Build k6 command
$K6Args = @("run")

# Add environment variables as -e flags
$ProfileData.env.PSObject.Properties | ForEach-Object {
    $K6Args += "-e"
    $K6Args += "$($_.Name)=$($_.Value)"
}

# Add additional arguments
if ($AdditionalArgs) {
    $K6Args += $AdditionalArgs
}

# Add main script
$K6Args += "main.js"

Write-Host "Running: k6 $($K6Args -join ' ')" -ForegroundColor Cyan
Write-Host ""

# Execute k6
& k6 $K6Args
