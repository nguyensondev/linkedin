# LinkedIn Job Scraper - Deployment Guide for AWS Lightsail Ubuntu VPS

## 📋 Tổng quan về Project

LinkedIn Job Scraper là một tool tự động tìm kiếm và theo dõi việc làm trên LinkedIn với các tính năng:

- **Scraping tự động**: Tìm kiếm jobs theo skills và location được cấu hình
- **Filtering thông minh**: Loại bỏ jobs ở Hanoi, chỉ lấy jobs trong 2 ngày gần nhất
- **Telegram notifications**: Gửi thông báo về jobs mới qua Telegram bot
- **Cron scheduling**: Chạy tự động mỗi 15 phút
- **Deduplication**: Tránh trùng lặp jobs giữa các lần chạy
- **Multiple output formats**: JSON và CSV

### Thành phần chính:
- `index.js`: Main application với cron job
- `scraper.js`: LinkedIn scraping logic với Puppeteer
- `telegram.js`: Telegram bot integration
- `config.js`: Cấu hình skills, location, Telegram credentials

### Dependencies:
- **Node.js 18+**: Runtime environment
- **Puppeteer**: Headless browser automation
- **Chromium**: Browser engine
- **node-cron**: Job scheduling
- **node-telegram-bot-api**: Telegram integration

## 🚀 Deployment Steps trên AWS Lightsail Ubuntu VPS

### Bước 1: Chuẩn bị AWS Lightsail Instance

1. **Tạo Lightsail Instance**:
   - Chọn Linux/Unix platform
   - Chọn Ubuntu 22.04 LTS
   - Chọn instance plan (tối thiểu $3.50/month)
   - Mở ports: 22 (SSH), 80 (HTTP), 443 (HTTPS)

2. **Kết nối SSH**:
   ```bash
   ssh ubuntu@your-instance-ip
   # hoặc dùng SSH key pair
   ssh -i your-key.pem ubuntu@your-instance-ip
   ```

### Bước 2: Upload Project Files

1. **Tạo thư mục và upload files**:
   ```bash
   # Từ máy local, zip project
   cd /Users/sonnguyen/Projects/LinkedIn
   tar -czf linkedin-scraper.tar.gz *.js *.json deploy/
   
   # Upload lên server
   scp linkedin-scraper.tar.gz ubuntu@your-instance-ip:~/
   
   # Trên server, extract
   cd ~
   tar -xzf linkedin-scraper.tar.gz
   ```

2. **Hoặc dùng git clone** (nếu có repository):
   ```bash
   git clone https://github.com/your-username/linkedin-scraper.git
   cd linkedin-scraper
   ```

### Bước 3: System Setup

1. **Chạy system setup script**:
   ```bash
   sudo bash deploy/setup.sh
   ```

   Script này sẽ:
   - Update system packages
   - Install Node.js 18.x
   - Install Chromium browser
   - Install Puppeteer dependencies
   - Tạo user `scraper`
   - Tạo thư mục `/opt/linkedin-scraper`
   - Configure Puppeteer environment

2. **Move project files**:
   ```bash
   sudo cp -r ~/linkedin-scraper/* /opt/linkedin-scraper/
   sudo chown -R scraper:scraper /opt/linkedin-scraper
   ```

### Bước 4: Project Setup

1. **Chạy project setup**:
   ```bash
   cd /opt/linkedin-scraper
   sudo -u scraper bash deploy/project-setup.sh
   ```

   Script này sẽ:
   - Install npm dependencies
   - Setup environment variables
   - Tạo logs directory
   - Test application loading

2. **Cấu hình Telegram Bot** (nếu cần):
   ```bash
   sudo -u scraper nano config.js
   ```
   
   Cập nhật:
   ```javascript
   telegram: {
     enabled: true,
     botToken: 'YOUR_BOT_TOKEN', // Lấy từ @BotFather
     chatId: 'YOUR_CHAT_ID'     // Lấy từ @userinfobot
   }
   ```

### Bước 5: Service Setup

1. **Setup systemd service**:
   ```bash
   sudo bash deploy/service-setup.sh
   ```

   Script này sẽ:
   - Install systemd service file
   - Tạo log files với permissions đúng
   - Enable service auto-start
   - Start service ngay lập tức

2. **Verify service đang chạy**:
   ```bash
   sudo systemctl status linkedin-scraper
   ```

### Bước 6: Nginx Setup (Optional - cho Web Monitoring)

1. **Setup Nginx reverse proxy**:
   ```bash
   sudo bash deploy/nginx-setup.sh
   ```

   Script này sẽ:
   - Install Nginx
   - Setup basic authentication
   - Configure reverse proxy cho monitoring
   - Enable access tới results và logs

2. **Access web interface**:
   - Results: `http://your-server-ip/results/`
   - Logs: `http://your-server-ip/logs/`
   - Health: `http://your-server-ip/health`

## 🔧 Configuration và Monitoring

### Cấu hình quan trọng

1. **Skills và Location** (`config.js`):
   ```javascript
   skills: ['React Native', 'Mobile Lead', 'Flutter', 'iOS Developer'],
   location: 'Vietnam',
   excludedLocations: ['Hanoi', 'Ha Noi', 'Hà Nội']
   ```

2. **Cron Schedule** (mặc định 15 phút):
   ```javascript
   cronSchedule: '*/15 * * * *'  // Mỗi 15 phút
   ```

3. **Output Files**:
   - `/opt/linkedin-scraper/jobs_result.json` - Kết quả mới nhất
   - `/opt/linkedin-scraper/jobs_result.csv` - Format CSV
   - `/opt/linkedin-scraper/jobs_previous.json` - Lần chạy trước (để so sánh)

### Service Management Commands

```bash
# Xem status
sudo systemctl status linkedin-scraper

# Stop/Start/Restart
sudo systemctl stop linkedin-scraper
sudo systemctl start linkedin-scraper
sudo systemctl restart linkedin-scraper

# Xem logs real-time
sudo journalctl -u linkedin-scraper -f

# Xem application logs
tail -f /opt/linkedin-scraper/logs/scraper.log
tail -f /opt/linkedin-scraper/logs/scraper-error.log
```

### File Structure trên Server

```
/opt/linkedin-scraper/
├── index.js                 # Main app
├── scraper.js              # Scraping logic
├── telegram.js             # Telegram integration
├── config.js               # Configuration
├── package.json            # Dependencies
├── .env                    # Environment variables
├── logs/                   # Log files
│   ├── scraper.log
│   └── scraper-error.log
├── deploy/                 # Deployment scripts
│   ├── setup.sh
│   ├── project-setup.sh
│   ├── service-setup.sh
│   ├── nginx-setup.sh
│   ├── linkedin-scraper.service
│   └── nginx-scraper.conf
├── jobs_result.json        # Latest results
├── jobs_result.csv         # CSV format
└── jobs_previous.json      # Previous run (for comparison)
```

## 🔍 Troubleshooting

### Common Issues

1. **Puppeteer fails to launch**:
   ```bash
   # Check Chromium installation
   which chromium-browser
   
   # Test Puppeteer
   sudo -u scraper node -e "
   const puppeteer = require('puppeteer');
   (async () => {
     const browser = await puppeteer.launch({
       executablePath: '/usr/bin/chromium-browser',
       args: ['--no-sandbox']
     });
     console.log('Puppeteer works!');
     await browser.close();
   })();
   "
   ```

2. **Service fails to start**:
   ```bash
   # Check detailed logs
   sudo journalctl -u linkedin-scraper -n 50
   
   # Check file permissions
   ls -la /opt/linkedin-scraper/
   
   # Test manual run
   sudo -u scraper cd /opt/linkedin-scraper && node index.js
   ```

3. **No jobs found**:
   - Check LinkedIn không block requests
   - Verify skills và location configuration
   - Check network connectivity từ server

4. **Telegram không hoạt động**:
   - Verify bot token và chat ID
   - Test manual send:
   ```bash
   curl -X POST "https://api.telegram.org/bot<TOKEN>/sendMessage" \
        -H "Content-Type: application/json" \
        -d '{"chat_id": "<CHAT_ID>", "text": "Test message"}'
   ```

### Performance Tuning

1. **Memory Usage**: Tool này sử dụng ~200-300MB RAM
2. **CPU Usage**: Spike khi scraping (1-2 phút), idle khi không chạy
3. **Network**: ~50-100MB bandwidth mỗi lần scrape
4. **Disk**: ~10-50MB cho logs và results

### Security Best Practices

1. **Firewall**:
   ```bash
   sudo ufw enable
   sudo ufw allow ssh
   sudo ufw allow 80   # Nếu dùng Nginx
   sudo ufw allow 443  # Nếu dùng HTTPS
   ```

2. **SSH Key Authentication**:
   - Disable password login
   - Use SSH keys only

3. **Regular Updates**:
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

4. **Log Rotation**:
   ```bash
   # Setup logrotate cho application logs
   sudo nano /etc/logrotate.d/linkedin-scraper
   ```

## 📊 Expected Results

Sau khi deploy thành công:

1. **Service chạy liên tục** và scrape mỗi 15 phút
2. **Jobs mới được gửi qua Telegram** ngay khi tìm thấy
3. **Results được lưu** ở JSON và CSV formats
4. **Web interface** (nếu setup Nginx) cho phép xem results và logs
5. **Auto-start** khi server reboot

### Sample Output

```json
{
  "timestamp": "2025-10-28T09:00:56.274Z",
  "totalJobs": 16,
  "skills": ["React Native", "Mobile Lead"],
  "location": "Vietnam",
  "excludedLocations": ["Hanoi", "Ha Noi"],
  "jobs": [
    {
      "title": "Lead React Native Engineer",
      "company": "KMS Technology",
      "location": "Ho Chi Minh City, Vietnam",
      "matchedSkills": ["React Native"],
      "postedDate": "2025-10-28",
      "postedText": "2 hours ago",
      "link": "https://linkedin.com/jobs/view/..."
    }
  ]
}
```

Deployment này đảm bảo tool chạy ổn định, tự động restart khi có lỗi, và có thể monitor dễ dàng qua logs và web interface.