#!/bin/bash

# LinkedIn Job Scraper - Service Setup Script
# Run this script as root to set up the systemd service

set -e  # Exit on any error

echo "🔧 Setting up LinkedIn Job Scraper as a System Service..."
echo "========================================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [[ $EUID -ne 0 ]]; then
   print_error "This script must be run as root (use sudo)"
   exit 1
fi

# Configuration
APP_DIR="/opt/linkedin-scraper"
SERVICE_NAME="linkedin-scraper"
SERVICE_FILE="/etc/systemd/system/${SERVICE_NAME}.service"

# Check if service file exists in deploy directory
if [[ ! -f "${APP_DIR}/deploy/linkedin-scraper.service" ]]; then
    print_error "Service file not found at ${APP_DIR}/deploy/linkedin-scraper.service"
    print_warning "Please ensure the deploy files are uploaded to the project directory"
    exit 1
fi

print_status "Installing systemd service file..."
cp "${APP_DIR}/deploy/linkedin-scraper.service" "$SERVICE_FILE"
print_success "Service file installed: $SERVICE_FILE"

print_status "Creating log files with proper permissions..."
mkdir -p "${APP_DIR}/logs"
touch "${APP_DIR}/logs/scraper.log"
touch "${APP_DIR}/logs/scraper-error.log"
chown -R scraper:scraper "${APP_DIR}/logs"
print_success "Log files created"

print_status "Reloading systemd daemon..."
systemctl daemon-reload
print_success "Systemd daemon reloaded"

print_status "Enabling service to start on boot..."
systemctl enable $SERVICE_NAME
print_success "Service enabled for auto-start"

print_status "Starting the service..."
systemctl start $SERVICE_NAME
print_success "Service started"

# Wait a moment for the service to start
sleep 3

print_status "Checking service status..."
if systemctl is-active --quiet $SERVICE_NAME; then
    print_success "✅ Service is running successfully!"
else
    print_error "❌ Service failed to start"
    print_warning "Check logs with: journalctl -u $SERVICE_NAME -f"
    exit 1
fi

echo ""
echo "🎉 LinkedIn Job Scraper Service Setup Complete!"
echo "==============================================="
echo ""
echo "Service Management Commands:"
echo "  📊 Check status:    sudo systemctl status $SERVICE_NAME"
echo "  🔴 Stop service:    sudo systemctl stop $SERVICE_NAME"
echo "  🟢 Start service:   sudo systemctl start $SERVICE_NAME"
echo "  🔄 Restart service: sudo systemctl restart $SERVICE_NAME"
echo "  📋 View logs:       sudo journalctl -u $SERVICE_NAME -f"
echo "  📁 App logs:        tail -f $APP_DIR/logs/scraper.log"
echo ""
echo "Configuration:"
echo "  📂 Project dir:     $APP_DIR"
echo "  ⚙️  Config file:     $APP_DIR/config.js"
echo "  📊 Results file:    $APP_DIR/jobs_result.json"
echo "  📋 Log files:       $APP_DIR/logs/"
echo ""
print_warning "The service will automatically run the scraper every 15 minutes"
print_warning "Check the logs to ensure it's working correctly"