const dotenv = require('dotenv');
const path = require('path');

// Load .env file from backend root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const environment = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/clipforge_ai',
  JWT_SECRET: process.env.JWT_SECRET || 'clipforge_super_secure_jwt_secret_dev_key_2026',
  JWT_EXPIRE: process.env.JWT_EXPIRE || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  PYTHON_AI_URL: process.env.PYTHON_AI_URL || 'http://127.0.0.1:8000',
  INTERNAL_SERVICE_SECRET: process.env.INTERNAL_SERVICE_SECRET || 'clipforge_local_service_secret_key_8899',
  MAX_FILE_SIZE_MB: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 200,
  UPLOAD_DIR: path.resolve(__dirname, '../../uploads'),
  PROCESSED_DIR: path.resolve(__dirname, '../../processed')
};

module.exports = environment;

