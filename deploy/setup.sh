#!/bin/bash

# LinkedIn Job Scraper - Auto Setup Script for Ubuntu VPS
# This script sets up the environment for running the LinkedIn job scraper on Ubuntu

set -e  # Exit on any error

echo "🚀 Starting LinkedIn Job Scraper Setup..."
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_DIR="/opt/linkedin-scraper"
APP_USER="scraper"
SERVICE_NAME="linkedin-scraper"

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

print_status "Updating system packages..."
apt update && apt upgrade -y

print_status "Installing required system packages..."
apt install -y curl wget git software-properties-common build-essential

# Install Node.js (using NodeSource repository)
print_status "Installing Node.js 18.x..."
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# Verify Node.js installation
NODE_VERSION=$(node --version)
NPM_VERSION=$(npm --version)
print_success "Node.js installed: $NODE_VERSION"
print_success "npm installed: $NPM_VERSION"

# Install Chromium for Puppeteer
print_status "Installing Chromium browser for Puppeteer..."
apt install -y chromium-browser

# Install additional dependencies for Puppeteer
print_status "Installing Puppeteer dependencies..."
apt install -y \
    ca-certificates \
    fonts-liberation \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libc6 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgbm1 \
    libgcc1 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
    libx11-6 \
    libx11-xcb1 \
    libxcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxss1 \
    libxtst6 \
    lsb-release \
    wget \
    xdg-utils

# Create application user
print_status "Creating application user: $APP_USER"
if ! id "$APP_USER" &>/dev/null; then
    useradd -r -s /bin/bash -d $APP_DIR $APP_USER
    print_success "User $APP_USER created"
else
    print_warning "User $APP_USER already exists"
fi

# Create application directory
print_status "Creating application directory: $APP_DIR"
mkdir -p $APP_DIR
chown $APP_USER:$APP_USER $APP_DIR

# Set Puppeteer to use system Chromium
print_status "Configuring Puppeteer to use system Chromium..."
echo 'export PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true' >> /etc/environment
echo 'export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser' >> /etc/environment

print_success "Base system setup completed!"
print_warning "Please upload your LinkedIn scraper code to: $APP_DIR"
print_warning "Then run the second part of the setup script"

echo ""
echo "Next steps:"
echo "1. Upload your project files to $APP_DIR"
echo "2. Run: sudo chown -R $APP_USER:$APP_USER $APP_DIR"
echo "3. Run the project setup script as the $APP_USER user"