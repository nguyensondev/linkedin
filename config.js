// Cấu hình cho LinkedIn Job Scraper
module.exports = {
  // Danh sách skills cần tìm kiếm
  skills: ['React Native', 'Mobile Lead', 'Mobile Leader', 'Mobile Manager'],
  
  // Location
  location: 'Vietnam',
  
  // Các location cần loại bỏ khỏi kết quả
  excludedLocations: [
    'Hanoi',
    'Hanoi Capital Region',
    'Ha Noi',
    'Hà Nội'
  ],
  
  // Loại job (fulltime, contract, etc)
  jobType: '',
  
  // Thời gian chạy scraper (30 phút = */30 * * * *)
  cronSchedule: '*/15 * * * *', // Chạy mỗi 30 phút
  
  // File lưu kết quả
  outputFile: 'jobs_result.json',
  
  // File lưu previous jobs để so sánh
  previousJobsFile: 'jobs_previous.json',
  
  // Số lượng job tối đa mỗi lần scrape
  maxJobs: 50,
  
  // Telegram Bot Configuration
  telegram: {
    enabled: true, // Bật/tắt tính năng gửi Telegram
    botToken: '6760141688:AAGh-TyR6ZABC5AR3i1_pP3Fv9hSQ-_bL3w', // Thay bằng token bot của bạn
    chatId: '1058860707' // Thay bằng chat ID của bạn
  }
};