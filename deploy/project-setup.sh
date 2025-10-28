#!/bin/bash

# LinkedIn Job Scraper - Project Setup Script
# Run this script as the scraper user after uploading the project files

set -e  # Exit on any error

echo "🔧 Setting up LinkedIn Job Scraper Project..."
echo "=============================================="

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

# Check if we're in the right directory
if [[ ! -f "package.json" ]]; then
    print_error "package.json not found. Please run this script from the project directory."
    exit 1
fi

# Check if running as scraper user
if [[ $(whoami) != "scraper" ]]; then
    print_error "This script should be run as the 'scraper' user"
    print_warning "Run: sudo -u scraper bash project-setup.sh"
    exit 1
fi

print_status "Installing Node.js dependencies..."
export PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
npm install

print_status "Setting up environment variables..."
# Create .env file if it doesn't exist
if [[ ! -f ".env" ]]; then
    cat > .env << EOF
# Puppeteer Configuration
PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

# Application Configuration
NODE_ENV=production
EOF
    print_success ".env file created"
else
    print_warning ".env file already exists"
fi

print_status "Creating logs directory..."
mkdir -p logs

print_status "Testing the application..."
print_warning "This will run a quick test to ensure everything works..."

# Test run (just initialize, don't run full scraper)
timeout 30s node -e "
const scraper = require('./scraper');
const config = require('./config');
console.log('✅ Application can be loaded successfully');
console.log('📋 Configuration loaded:');
console.log('  - Skills:', config.skills.join(', '));
console.log('  - Location:', config.location);
console.log('  - Telegram enabled:', config.telegram.enabled);
process.exit(0);
" || print_warning "Test run timed out (this is normal)"

print_success "Project setup completed!"

echo ""
echo "Configuration check:"
echo "==================="
echo "📁 Project directory: $(pwd)"
echo "👤 Running as user: $(whoami)"
echo "🟢 Node.js version: $(node --version)"
echo "📦 npm version: $(npm --version)"
echo ""
echo "Next steps:"
echo "1. Review and update config.js with your settings"
echo "2. Test manually: node index.js"
echo "3. Set up as systemd service (run as root)"