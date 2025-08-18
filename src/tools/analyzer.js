import puppeteer from 'puppeteer';
import logger from '../utils/logger.js';
import config from '../utils/config.js';

/**
 * Website Analyzer Tool
 * Uses Puppeteer to scan a website and return important info
 */
export class WebsiteAnalyzer {
  // Main function to analyze
  static async analyzeWebsite(url) {
    logger.info(`🔍 Starting website analysis for: ${url}`);
    const spinner = logger.startSpinner('Opening site in headless browser...');
    let browser;

    try {
      browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
      const page = await browser.newPage();
      await page.setUserAgent(config.scraping.userAgent);
      await page.setViewport({ width: 1920, height: 1080 });

      spinner.text = 'Loading and analyzing...';
      await page.goto(url, { waitUntil: 'networkidle2', timeout: config.scraping.timeout });

      // Analyze the page’s structure, assets, and tech
      const analysis = await page.evaluate(() => {
        const getAssets = (selector, attribute = 'src') => (
          Array.from(document.querySelectorAll(selector))
            .map(el => el.getAttribute(attribute))
            .filter(Boolean)
        );
        const getFramework = () => {
          if (window.React) return 'React';
          if (window.Vue) return 'Vue.js';
          if (window.angular) return 'Angular';
          if (window.jQuery) return 'jQuery';
          if (document.querySelector('[data-reactroot]')) return 'React';
          if (document.querySelector('[ng-app]')) return 'Angular';
          if (document.querySelector('[v-app]')) return 'Vue.js';
          return 'Unknown/Vanilla JS';
        };
        return {
          url: window.location.href,
          title: document.title,
          framework: getFramework(),
          metadata: {
            description: (document.querySelector('meta[name="description"]') || {}).content || "",
            author: (document.querySelector('meta[name="author"]') || {}).content || "",
          },
          assets: {
            images: getAssets('img[src]'),
            css: getAssets('link[rel="stylesheet"]', 'href'),
            js: getAssets('script[src]'),
            icons: getAssets('link[rel*="icon"]', 'href'),
          },
          elementCount: document.querySelectorAll('*').length
        };
      });

      await browser.close();
      logger.stopSpinner(`✅ Analysis finished: ${analysis.framework}, ${analysis.assets.images.length} images found.`);
      return JSON.stringify(analysis, null, 2);
    } catch (err) {
      if (browser) await browser.close();
      logger.failSpinner('❌ Analysis failed');
      throw new Error(`Analysis failed: ${err.message}`);
    }
  }
}

export default WebsiteAnalyzer;
