const cron = require('node-cron');
const fs = require('fs').promises;
const LinkedInJobScraper = require('./scraper');
const TelegramNotifier = require('./telegram');
const config = require('./config');

class JobScraperApp {
  constructor() {
    this.isRunning = false;
    this.telegram = new TelegramNotifier(config);
    this.isFirstRun = true;
  }

  async loadPreviousJobs() {
    try {
      const data = await fs.readFile(config.previousJobsFile, 'utf-8');
      const result = JSON.parse(data);
      return result.jobs || [];
    } catch (error) {
      // File không tồn tại hoặc lỗi đọc = first run
      return [];
    }
  }

  async savePreviousJobs(jobs) {
    const data = {
      timestamp: new Date().toISOString(),
      totalJobs: jobs.length,
      jobs: jobs
    };
    await fs.writeFile(
      config.previousJobsFile,
      JSON.stringify(data, null, 2),
      'utf-8'
    );
  }

  compareJobs(newJobs, previousJobs) {
    // Tạo Set của previous job keys để compare nhanh
    const previousJobKeys = new Set(
      previousJobs.map(job => `${job.title}-${job.company}`)
    );

    // Tìm jobs mới (chưa có trong previous)
    const newJobsList = newJobs.filter(job => {
      const jobKey = `${job.title}-${job.company}`;
      return !previousJobKeys.has(jobKey);
    });

    return newJobsList;
  }

  async runScraper() {
    if (this.isRunning) {
      console.log('⚠️ Scraper đang chạy, bỏ qua lần này');
      return;
    }

    this.isRunning = true;
    const startTime = new Date();
    console.log('\n' + '='.repeat(60));
    console.log(`🕐 Bắt đầu scrape: ${startTime.toLocaleString('vi-VN')}`);
    console.log('='.repeat(60));

    const scraper = new LinkedInJobScraper(config);

    try {
      // Load previous jobs để so sánh
      const previousJobs = await this.loadPreviousJobs();
      this.isFirstRun = previousJobs.length === 0;

      if (this.isFirstRun) {
        console.log('🆕 Đây là lần chạy đầu tiên');
      } else {
        console.log(`📋 Có ${previousJobs.length} jobs từ lần trước`);
      }

      await scraper.initialize();
      const currentJobs = await scraper.scrapeAllSkills();

      // So sánh để tìm jobs mới
      let newJobs = [];
      if (this.isFirstRun) {
        newJobs = currentJobs; // First run = tất cả là mới
      } else {
        newJobs = this.compareJobs(currentJobs, previousJobs);
      }

      console.log('\n' + '='.repeat(60));
      console.log(`✅ Hoàn thành! Tìm thấy ${currentJobs.length} jobs`);
      console.log(`🆕 Có ${newJobs.length} jobs mới`);
      console.log('='.repeat(60));

      // Lưu kết quả hiện tại
      await this.saveResults(currentJobs);

      // Gửi Telegram cho jobs mới
      if (this.telegram.isEnabled()) {
        if (newJobs.length > 0) {
          console.log('\n📱 Gửi thông báo Telegram...');
          await this.telegram.sendBulkJobs(newJobs, !this.isFirstRun);
          
          // Gửi summary
          await this.telegram.sendSummary(
            currentJobs.length,
            newJobs.length,
            config.skills,
            config.location
          );
        } else {
          console.log('\n📱 Không có job mới, không gửi Telegram');
        }
      }

      // Lưu current jobs làm previous jobs cho lần sau
      await this.savePreviousJobs(currentJobs);

      const endTime = new Date();
      const duration = ((endTime - startTime) / 1000).toFixed(2);
      console.log(`\n⏱️ Thời gian: ${duration}s`);

    } catch (error) {
      console.error('❌ Lỗi khi chạy scraper:', error);
    } finally {
      await scraper.close();
      this.isRunning = false;
    }
  }

  async saveResults(jobs) {
    const result = {
      timestamp: new Date().toISOString(),
      totalJobs: jobs.length,
      skills: config.skills,
      location: config.location,
      excludedLocations: config.excludedLocations,
      jobs: jobs
    };

    await fs.writeFile(
      config.outputFile,
      JSON.stringify(result, null, 2),
      'utf-8'
    );

    // Lưu thêm file CSV để dễ xem
    await this.saveToCsv(jobs);
  }

  async saveToCsv(jobs) {
    const csvFile = config.outputFile.replace('.json', '.csv');
    
    let csv = 'Title,Company,Location,Skills,Posted Date,Posted Time,Link\n';
    
    jobs.forEach(job => {
      const skills = job.matchedSkills ? job.matchedSkills.join('; ') : '';
      const postedDateTime = job.postedDate ? new Date(job.postedDate).toISOString() : '';
      const postedText = job.postedText || '';
      
      const row = [
        `"${job.title.replace(/"/g, '""')}"`,
        `"${job.company.replace(/"/g, '""')}"`,
        `"${job.location.replace(/"/g, '""')}"`,
        `"${skills}"`,
        `"${postedDateTime}"`,
        `"${postedText}"`,
        `"${job.link}"`
      ].join(',');
      
      csv += row + '\n';
    });

    await fs.writeFile(csvFile, csv, 'utf-8');
    console.log(`📊 File CSV đã lưu: ${csvFile}`);
  }

  start() {
    console.log('🚀 LinkedIn Job Scraper đã khởi động!');
    console.log('📋 Cấu hình:');
    console.log(`   - Skills: ${config.skills.join(', ')}`);
    console.log(`   - Location: ${config.location}`);
    console.log(`   - Excluded Locations: ${config.excludedLocations.join(', ')}`);
    console.log(`   - Schedule: Mỗi 30 phút`);
    console.log(`   - Output: ${config.outputFile}`);
    console.log(`   - Telegram: ${config.telegram.enabled ? 'Enabled ✅' : 'Disabled ❌'}`);
    console.log('');

    // Chạy ngay lần đầu
    console.log('▶️ Chạy lần đầu tiên...');
    this.runScraper();

    // Lên lịch chạy mỗi 30 phút
    cron.schedule(config.cronSchedule, () => {
      console.log('\n⏰ Đến giờ chạy scraper theo lịch...');
      this.runScraper();
    });

    console.log('✅ Đã thiết lập cron job - scraper sẽ chạy mỗi 30 phút');
    console.log('💡 Nhấn Ctrl+C để dừng\n');
  }
}

// Khởi động ứng dụng
const app = new JobScraperApp();
app.start();

// Xử lý graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Đang dừng scraper...');
  process.exit(0);
});