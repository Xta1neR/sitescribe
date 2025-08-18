import logger from './src/utils/logger.js';
import { validateConfig } from './src/utils/config.js';

console.log('🧪 Testing Basic Setup...\n');

try {
  validateConfig();
  logger.success('✅ Configuration is valid');
  logger.info('✅ Logger is working');
  logger.warning('✅ Warning messages work');
  logger.error('✅ Error messages work (this is just a test)');
  
  console.log('\n🎉 Basic setup is working!');
  console.log('📋 Ready to continue building...');
  
} catch (error) {
  logger.error(`Configuration error: ${error.message}`);
  console.log('\n❌ Please check your .env file and make sure OPENAI_API_KEY is set');
}
