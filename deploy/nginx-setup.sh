#!/bin/bash

# LinkedIn Job Scraper - Nginx Setup Script (Optional)
# This sets up a simple web interface to monitor the scraper

set -e  # Exit on any error

echo "🌐 Setting up Nginx for LinkedIn Job Scraper Monitoring..."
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

# Install Nginx
print_status "Installing Nginx..."
apt update
apt install -y nginx apache2-utils

# Start and enable Nginx
systemctl start nginx
systemctl enable nginx
print_success "Nginx installed and started"

# Create basic auth (optional)
print_status "Setting up basic authentication..."
read -p "Enter username for web access: " username
htpasswd -c /etc/nginx/.htpasswd "$username"
print_success "Basic authentication configured"

# Copy Nginx configuration
print_status "Installing Nginx configuration..."
if [[ -f "/opt/linkedin-scraper/deploy/nginx-scraper.conf" ]]; then
    cp /opt/linkedin-scraper/deploy/nginx-scraper.conf /etc/nginx/sites-available/linkedin-scraper
    
    # Remove default site and enable our site
    rm -f /etc/nginx/sites-enabled/default
    ln -sf /etc/nginx/sites-available/linkedin-scraper /etc/nginx/sites-enabled/
    
    print_success "Nginx configuration installed"
else
    print_error "Nginx configuration file not found"
    exit 1
fi

# Test Nginx configuration
print_status "Testing Nginx configuration..."
nginx -t
print_success "Nginx configuration is valid"

# Reload Nginx
print_status "Reloading Nginx..."
systemctl reload nginx
print_success "Nginx reloaded"

# Configure firewall (if UFW is enabled)
if command -v ufw &> /dev/null && ufw status | grep -q "Status: active"; then
    print_status "Configuring firewall for HTTP..."
    ufw allow 'Nginx Full'
    print_success "Firewall configured"
fi

echo ""
echo "🎉 Nginx Setup Complete!"
echo "========================"
echo ""
echo "Web Interface URLs:"
echo "  📊 Job Results:     http://your-server-ip/results/"
echo "  📋 Logs:            http://your-server-ip/logs/"
echo "  ❤️  Health Check:   http://your-server-ip/health"
echo ""
echo "Files you can access:"
echo "  📄 jobs_result.json"
echo "  📄 jobs_result.csv"
echo "  📄 jobs_previous.json"
echo "  📄 scraper.log"
echo "  📄 scraper-error.log"
echo ""
print_warning "Remember to replace 'your-domain.com' in the Nginx config with your actual domain/IP"
print_warning "For production, consider setting up SSL/HTTPS"