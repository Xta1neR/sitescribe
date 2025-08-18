import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config();

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    maxTokens: 4096,
    temperature: 0.7
  },

  scraping: {
    timeout: parseInt(process.env.DEFAULT_TIMEOUT) || 30000,
    maxConcurrentDownloads: parseInt(process.env.MAX_CONCURRENT_DOWNLOADS) || 5,
    respectRobotsTxt: process.env.RESPECT_ROBOTS_TXT === 'true',
    userAgent: 'AI-Website-Cloner/1.0'
  },

  output: {
    defaultDir: process.env.DEFAULT_OUTPUT_DIR || './cloned-sites',
    optimizeAssets: process.env.OPTIMIZE_ASSETS === 'true'
  },

  paths: {
    root: path.resolve(__dirname, '../..'),
    src: path.resolve(__dirname, '..'),
    output: path.resolve(__dirname, '../../output')
  }
};

export function validateConfig() {
  if (!config.openai.apiKey) {
    throw new Error('❌ OPENAI_API_KEY is missing! Please add it to your .env file.');
  }
  if (config.openai.apiKey === 'your_openai_api_key_here') {
    throw new Error('❌ Please replace the placeholder with your real OpenAI API key in .env');
  }
  return true;
}

export default config;
