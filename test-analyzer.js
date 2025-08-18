import WebsiteAnalyzer from './src/tools/analyzer.js';

(async () => {
  try {
    const result = await WebsiteAnalyzer.analyzeWebsite('https://example.com');
    console.log('Result:', result);
  } catch (err) {
    console.error('Error:', err.message);
  }
})();
