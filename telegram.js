const TelegramBot = require('node-telegram-bot-api');

class TelegramNotifier {
  constructor(config) {
    this.config = config;
    this.bot = null;
    
    if (config.telegram.enabled && config.telegram.botToken) {
      try {
        this.bot = new TelegramBot(config.telegram.botToken, { polling: false });
        console.log('✅ Telegram bot đã kết nối');
      } catch (error) {
        console.error('❌ Lỗi kết nối Telegram bot:', error.message);
      }
    }
  }

  isEnabled() {
    return this.config.telegram.enabled && this.bot !== null;
  }

  formatJobMessage(job, isNew = true) {
    const emoji = isNew ? '🆕' : '📋';
    const skills = job.matchedSkills ? job.matchedSkills.join(', ') : 'N/A';
    
    let message = `${emoji} *${this.escapeMarkdown(job.title)}*\n\n`;
    message += `🏢 *Company:* ${this.escapeMarkdown(job.company)}\n`;
    message += `📍 *Location:* ${this.escapeMarkdown(job.location)}\n`;
    message += `💼 *Skills:* ${this.escapeMarkdown(skills)}\n`;
    message += `⏰ *Posted:* ${job.postedText || this.formatDate(job.postedDate)}\n`;
    message += `\n🔗 [Apply Now](${job.link})`;
    
    return message;
  }

  escapeMarkdown(text) {
    if (!text) return '';
    // Escape các ký tự đặc biệt trong Markdown
    return text
      .replace(/\_/g, '\\_')
      .replace(/\*/g, '\\*')
      .replace(/\[/g, '\\[')
      .replace(/\]/g, '\\]')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .replace(/\~/g, '\\~')
      .replace(/\`/g, '\\`')
      .replace(/\>/g, '\\>')
      .replace(/\#/g, '\\#')
      .replace(/\+/g, '\\+')
      .replace(/\-/g, '\\-')
      .replace(/\=/g, '\\=')
      .replace(/\|/g, '\\|')
      .replace(/\{/g, '\\{')
      .replace(/\}/g, '\\}')
      .replace(/\./g, '\\.')
      .replace(/\!/g, '\\!');
  }

  formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  async sendJob(job, isNew = true) {
    if (!this.isEnabled()) {
      return false;
    }

    try {
      const message = this.formatJobMessage(job, isNew);
      
      await this.bot.sendMessage(
        this.config.telegram.chatId,
        message,
        {
          parse_mode: 'Markdown',
          disable_web_page_preview: false
        }
      );
      
      return true;
    } catch (error) {
      console.error('❌ Lỗi gửi Telegram message:', error.message);
      return false;
    }
  }

  async sendBulkJobs(jobs, newJobsOnly = false) {
    if (!this.isEnabled()) {
      console.log('⚠️ Telegram không được bật hoặc cấu hình chưa đúng');
      return 0;
    }

    let sentCount = 0;
    const totalJobs = jobs.length;

    console.log(`\n📤 Bắt đầu gửi ${totalJobs} jobs lên Telegram...`);

    // Gửi header message
    const headerMessage = newJobsOnly 
      ? `🎯 *${totalJobs} NEW Jobs Found!*\n\n` 
      : `📋 *${totalJobs} Jobs Found (First Run)*\n\n`;
    
    try {
      await this.bot.sendMessage(
        this.config.telegram.chatId,
        headerMessage,
        { parse_mode: 'Markdown' }
      );
    } catch (error) {
      console.error('❌ Lỗi gửi header:', error.message);
    }

    // Gửi từng job
    for (const job of jobs) {
      const success = await this.sendJob(job, newJobsOnly);
      if (success) {
        sentCount++;
        console.log(`  ✅ Đã gửi: ${job.title}`);
      }
      
      // Delay để tránh rate limit (Telegram cho phép ~30 messages/second)
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(`\n✅ Đã gửi ${sentCount}/${totalJobs} jobs lên Telegram`);
    return sentCount;
  }

  async sendSummary(totalJobs, newJobs, skills, location) {
    if (!this.isEnabled()) {
      return false;
    }

    try {
      let message = `📊 *Job Scraper Summary*\n\n`;
      message += `🔍 *Skills:* ${this.escapeMarkdown(skills.join(', '))}\n`;
      message += `📍 *Location:* ${this.escapeMarkdown(location)}\n`;
      message += `📋 *Total Jobs:* ${totalJobs}\n`;
      message += `🆕 *New Jobs:* ${newJobs}\n`;
      message += `⏰ *Time:* ${this.formatDate(new Date().toISOString())}`;

      await this.bot.sendMessage(
        this.config.telegram.chatId,
        message,
        { parse_mode: 'Markdown' }
      );
      
      return true;
    } catch (error) {
      console.error('❌ Lỗi gửi summary:', error.message);
      return false;
    }
  }
}

module.exports = TelegramNotifier;