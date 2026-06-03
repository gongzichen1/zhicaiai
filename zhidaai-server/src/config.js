module.exports = {
  port: process.env.PORT || 3000,
  jwtSecret: process.env.JWT_SECRET || 'zhidaai-jwt-secret-change-in-production',
  jwtExpiresIn: '7d',
  dbPath: process.env.DB_PATH || './data/zhidaai.db',
  wx: {
    appId: process.env.WX_APP_ID || '',
    appSecret: process.env.WX_APP_SECRET || ''
  },
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY || '',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat'
  },
  upload: {
    dir: process.env.UPLOAD_DIR || './data/uploads',
    maxFileSize: 10 * 1024 * 1024 // 10MB
  }
};
