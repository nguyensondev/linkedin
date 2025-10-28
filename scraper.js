const puppeteer = require('puppeteer');

class LinkedInJobScraper {
  constructor(config) {
    this.config = config;
    this.browser = null;
    this.page = null;
  }

  async initialize() {
    console.log('🚀 Khởi tạo browser...');
    this.browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu'
      ]
    });
    this.page = await this.browser.newPage();
    await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  }

  async scrapeJobsBySkill(skill) {
    try {
      console.log(`\n🔍 Tìm kiếm jobs cho skill: ${skill}`);
      
      // Tạo URL tìm kiếm LinkedIn với filter f_TPR=r172800 (2 ngày gần nhất)
      // r172800 = 2 days in seconds (2 * 24 * 60 * 60 = 172800)
      const searchUrl = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(skill)}&location=${encodeURIComponent(this.config.location)}&f_TPR=r172800&sortBy=DD`;
      
      console.log(`📍 Truy cập: ${searchUrl}`);
      await this.page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 30000 });
      
      // Đợi job listings load
      await this.page.waitForSelector('.jobs-search__results-list', { timeout: 15000 }).catch(() => {
        console.log('⚠️ Không tìm thấy danh sách jobs');
      });

      // Scroll để load thêm jobs
      await this.autoScroll();

      // Lấy danh sách jobs
      const jobs = await this.page.evaluate((searchSkill) => {
        const jobElements = document.querySelectorAll('.base-card');
        const jobList = [];

        jobElements.forEach((element) => {
          try {
            const titleElement = element.querySelector('.base-search-card__title');
            const companyElement = element.querySelector('.base-search-card__subtitle');
            const locationElement = element.querySelector('.job-search-card__location');
            const linkElement = element.querySelector('.base-card__full-link');
            const timeElement = element.querySelector('time');

            const title = titleElement ? titleElement.innerText.trim() : '';
            const company = companyElement ? companyElement.innerText.trim() : '';
            const location = locationElement ? locationElement.innerText.trim() : '';
            const link = linkElement ? linkElement.href : '';
            const postedDate = timeElement ? timeElement.getAttribute('datetime') : '';
            const postedText = timeElement ? timeElement.innerText.trim() : '';

            if (title && company) {
              jobList.push({
                title,
                company,
                location,
                link,
                postedDate,
                postedText,
                searchSkill
              });
            }
          } catch (err) {
            console.error('Error parsing job element:', err);
          }
        });

        return jobList;
      }, skill);

      console.log(`✅ Tìm thấy ${jobs.length} jobs cho skill: ${skill}`);
      return jobs;

    } catch (error) {
      console.error(`❌ Lỗi khi scrape skill ${skill}:`, error.message);
      return [];
    }
  }

  async autoScroll() {
    await this.page.evaluate(async () => {
      await new Promise((resolve) => {
        let totalHeight = 0;
        const distance = 100;
        const timer = setInterval(() => {
          const scrollHeight = document.body.scrollHeight;
          window.scrollBy(0, distance);
          totalHeight += distance;

          if (totalHeight >= scrollHeight || totalHeight >= 3000) {
            clearInterval(timer);
            resolve();
          }
        }, 100);
      });
    });
    
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  isWithinLast2Days(postedDate) {
    if (!postedDate) return false;
    
    const now = new Date();
    const jobDate = new Date(postedDate);
    const diffTime = Math.abs(now - jobDate);
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    
    return diffDays <= 2;
  }

  isExcludedLocation(jobLocation) {
    if (!jobLocation) return false;
    
    const locationLower = jobLocation.toLowerCase();
    
    // Kiểm tra xem location có chứa bất kỳ excluded location nào không
    return this.config.excludedLocations.some(excluded => {
      const excludedLower = excluded.toLowerCase();
      return locationLower.includes(excludedLower);
    });
  }

  matchSkillInText(text, skill) {
    if (!text || !skill) return false;
    
    const textLower = text.toLowerCase();
    const skillLower = skill.toLowerCase();
    
    // Các biến thể phổ biến của skill
    const skillVariants = [
      skillLower,
      skillLower.replace(/\s+/g, ''), // NodeJS -> nodejs
      skillLower.replace(/\s+/g, '-'), // Node JS -> node-js
      skillLower.replace(/\s+/g, '.'), // Node JS -> node.js
    ];
    
    // Kiểm tra xem có bất kỳ biến thể nào xuất hiện không
    return skillVariants.some(variant => {
      // Match whole word hoặc part of compound word
      const regex = new RegExp(`\\b${variant}\\b|${variant}`, 'i');
      return regex.test(textLower);
    });
  }

  filterJobsBySkill(jobs, skill) {
    console.log(`\n🔍 Double check skill match và location cho: ${skill}`);
    
    const filtered = jobs.filter(job => {
      // Kiểm tra 1: Phải trong vòng 2 ngày
      const isRecent = this.isWithinLast2Days(job.postedDate);
      if (!isRecent) {
        return false;
      }
      
      // Kiểm tra 2: Location không được nằm trong excluded list
      if (this.isExcludedLocation(job.location)) {
        console.log(`  ❌ Excluded location: "${job.title}" - ${job.location}`);
        return false;
      }
      
      // Kiểm tra 3: Skill phải match trong title HOẶC searchSkill
      const hasSkillInTitle = this.matchSkillInText(job.title, skill);
      const isSearchedByThisSkill = job.searchSkill && 
                                     job.searchSkill.toLowerCase() === skill.toLowerCase();
      
      const matched = hasSkillInTitle || isSearchedByThisSkill;
      
      if (matched) {
        console.log(`  ✅ Match: "${job.title}" - ${job.location} - ${job.postedText || job.postedDate}`);
      }
      
      return matched;
    });
    
    console.log(`📊 Kết quả: ${filtered.length}/${jobs.length} jobs match skill "${skill}" và không ở Hanoi`);
    return filtered;
  }

  async scrapeAllSkills() {
    const allJobs = [];
    const uniqueJobs = new Map();

    for (const skill of this.config.skills) {
      try {
        const jobs = await this.scrapeJobsBySkill(skill);
        
        // Filter jobs có skill match VÀ trong 2 ngày gần nhất
        const filteredJobs = this.filterJobsBySkill(jobs, skill);
        
        // Thêm vào danh sách, tránh trùng lặp
        filteredJobs.forEach(job => {
          const jobKey = `${job.title}-${job.company}`;
          if (!uniqueJobs.has(jobKey)) {
            job.matchedSkills = [skill];
            uniqueJobs.set(jobKey, job);
          } else {
            // Nếu đã có, thêm skill vào danh sách matched skills
            const existingJob = uniqueJobs.get(jobKey);
            if (!existingJob.matchedSkills.includes(skill)) {
              existingJob.matchedSkills.push(skill);
            }
          }
        });

        console.log(`📊 Jobs match cho ${skill}: ${filteredJobs.length}`);
        
        // Đợi một chút giữa các requests
        await new Promise(resolve => setTimeout(resolve, 3000));
        
      } catch (error) {
        console.error(`❌ Lỗi khi xử lý skill ${skill}:`, error.message);
      }
    }

    // Chuyển về array và sắp xếp theo thời gian mới nhất
    const jobsArray = Array.from(uniqueJobs.values());
    
    // Sort theo postedDate (mới nhất lên đầu)
    jobsArray.sort((a, b) => {
      const dateA = new Date(a.postedDate);
      const dateB = new Date(b.postedDate);
      return dateB - dateA; // Descending order (mới nhất trước)
    });

    console.log(`\n📋 Tổng cộng: ${jobsArray.length} jobs unique (đã sắp xếp theo thời gian mới nhất)`);
    
    return jobsArray.slice(0, this.config.maxJobs);
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      console.log('🔒 Đã đóng browser');
    }
  }
}

module.exports = LinkedInJobScraper;