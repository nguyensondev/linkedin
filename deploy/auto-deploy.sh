#!/bin/bash

# LinkedIn Job Scraper - Complete Deployment Script
# This script automates the entire deployment process

set -e  # Exit on any error

echo "🚀 LinkedIn Job Scraper - Complete Auto Deployment"
echo "=================================================="
echo "This script will set up the entire LinkedIn scraper on your Ubuntu VPS"
echo ""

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

# Get current directory (should be the project directory)
PROJECT_DIR=$(pwd)
if [[ ! -f "$PROJECT_DIR/package.json" ]]; then
    print_error "package.json not found. Please run this script from the project directory."
    exit 1
fi

print_status "Starting complete deployment from: $PROJECT_DIR"

# Configuration
APP_DIR="/opt/linkedin-scraper"
APP_USER="scraper"

# Step 1: System Setup
print_status "Step 1/5: System Setup..."
bash "$PROJECT_DIR/deploy/setup.sh"

# Step 2: Copy project files
print_status "Step 2/5: Copying project files..."
mkdir -p $APP_DIR
cp -r "$PROJECT_DIR"/* $APP_DIR/
chown -R $APP_USER:$APP_USER $APP_DIR
print_success "Project files copied to $APP_DIR"

# Step 3: Project Setup
print_status "Step 3/5: Project Setup..."
cd $APP_DIR
sudo -u $APP_USER bash deploy/project-setup.sh

# Step 4: Service Setup
print_status "Step 4/5: Service Setup..."
bash deploy/service-setup.sh

# Step 5: Ask about Nginx
echo ""
read -p "Do you want to set up Nginx for web monitoring? (y/n): " setup_nginx
if [[ $setup_nginx =~ ^[Yy]$ ]]; then
    print_status "Step 5/5: Nginx Setup..."
    bash deploy/nginx-setup.sh
    print_success "Nginx monitoring interface configured"
else
    print_warning "Skipping Nginx setup"
fi

echo ""
echo "🎉 DEPLOYMENT COMPLETE!"
echo "======================"
echo ""
print_success "✅ LinkedIn Job Scraper is now running as a service"
print_success "✅ Service will automatically start on boot"
print_success "✅ Scraper runs every 15 minutes"
echo ""
echo "📋 Quick Status Check:"
echo "  Service Status: $(systemctl is-active linkedin-scraper)"
echo "  Service Enabled: $(systemctl is-enabled linkedin-scraper)"
echo ""
echo "🔧 Management Commands:"
echo "  sudo systemctl status linkedin-scraper    # Check status"
echo "  sudo systemctl restart linkedin-scraper   # Restart service"
echo "  sudo journalctl -u linkedin-scraper -f    # View live logs"
echo "  tail -f $APP_DIR/logs/scraper.log         # View app logs"
echo ""
echo "📁 Important Files:"
echo "  Config:     $APP_DIR/config.js"
echo "  Results:    $APP_DIR/jobs_result.json"
echo "  CSV:        $APP_DIR/jobs_result.csv"
echo "  Logs:       $APP_DIR/logs/"
echo ""

if [[ $setup_nginx =~ ^[Yy]$ ]]; then
    echo "🌐 Web Interface:"
    echo "  Results:    http://$(curl -s ifconfig.me)/results/"
    echo "  Logs:       http://$(curl -s ifconfig.me)/logs/"
    echo "  Health:     http://$(curl -s ifconfig.me)/health"
    echo ""
fi

print_warning "⚠️  NEXT STEPS:"
echo "1. Review and update the configuration file:"
echo "   sudo nano $APP_DIR/config.js"
echo ""
echo "2. Update your Telegram bot settings (if needed):"
echo "   - botToken: Get from @BotFather on Telegram"
echo "   - chatId: Get from @userinfobot on Telegram"
echo ""
echo "3. Restart the service after config changes:"
echo "   sudo systemctl restart linkedin-scraper"
echo ""
echo "4. Monitor the first few runs:"
echo "   sudo journalctl -u linkedin-scraper -f"
echo ""
print_success "🎯 Your LinkedIn Job Scraper is ready to work!"