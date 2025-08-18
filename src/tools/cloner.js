import scraper from 'website-scraper';
import PuppeteerPlugin from 'website-scraper-puppeteer';
import path from 'path';
import fs from 'fs-extra';
import logger from '../utils/logger.js';
import FileManager from '../utils/fileManager.js';
import config from '../utils/config.js';

/**
 * Website Cloner Tool
 * Uses website-scraper + Puppeteer to download entire websites
 */
export class WebsiteCloner {
  static async cloneWebsite(url, outputDir) {
    logger.info(`🎯 Starting website cloning for: ${url}`);
    const spinner = logger.startSpinner('Preparing cloner...');
    
    try {
      // If no outputDir provided, generate a unique one
      if (!outputDir) {
        const timestamp = Date.now();
        const urlObj = new URL(url);
        const domain = urlObj.hostname.replace(/[^a-zA-Z0-9]/g, '-');
        outputDir = `./cloned-${domain}-${timestamp}`;
      }

      // Always ensure we have a clean, unique directory
      let finalOutputDir = outputDir;
      let counter = 1;
      while (await fs.pathExists(finalOutputDir)) {
        finalOutputDir = `${outputDir}-${counter}`;
        counter++;
      }

      spinner.text = `Creating directory: ${finalOutputDir}`;
      await FileManager.ensureDir(finalOutputDir);
      
      spinner.text = 'Cloning website (with dynamic content support)...';

      const scraperOptions = {
        urls: [url],
        directory: finalOutputDir,
        sources: [
          { selector: 'img', attr: 'src' },
          { selector: 'img', attr: 'data-src' },
          { selector: 'link[rel="stylesheet"]', attr: 'href' },
          { selector: 'script', attr: 'src' },
          { selector: 'link[rel="icon"]', attr: 'href' },
          { selector: 'link[rel="shortcut icon"]', attr: 'href' },
        ],
        plugins: [
          new PuppeteerPlugin({
            launchOptions: { 
              headless: "new",
              args: ['--no-sandbox', '--disable-setuid-sandbox']
            },
            scrollToBottom: { timeout: 10000, viewportN: 10 },
            blockNavigation: true,
            gotoOptions: {
              waitUntil: 'networkidle2',
              timeout: config.scraping.timeout
            }
          }),
        ],
        request: {
          delay: 1000,
          headers: {
            'User-Agent': config.scraping.userAgent
          }
        },
        requestConcurrency: 2,
        maxDepth: 1,
        
        filenameGenerator: (resource, options, occupiedNames) => {
          let filename = resource.getFilename();
          filename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
          
          if (!path.extname(filename)) {
            const mimeType = resource.getMimeType() || '';
            if (mimeType.includes('html')) filename += '.html';
            else if (mimeType.includes('css')) filename += '.css';
            else if (mimeType.includes('javascript')) filename += '.js';
            else filename += '.html';
          }
          
          return filename;
        },
      };

      // Execute the scraping
      const results = await scraper(scraperOptions);
      
      // Create a summary file
      const summary = {
        originalUrl: url,
        clonedDate: new Date().toISOString(),
        totalFiles: results.length,
        outputDirectory: finalOutputDir,
        success: true,
        files: results.map(r => ({
          url: r.url,
          filename: r.filename
        }))
      };
      
      await fs.writeFile(
        path.join(finalOutputDir, 'clone-summary.json'),
        JSON.stringify(summary, null, 2)
      );

      logger.stopSpinner(`✅ Website cloning complete! ${results.length} files saved to ${finalOutputDir}`);
      return `Website successfully cloned to ${finalOutputDir}. Downloaded ${results.length} files including HTML, CSS, JavaScript, and images.`;
      
    } catch (error) {
      logger.failSpinner(`❌ Website cloning failed: ${error.message}`);
      throw new Error(`Website cloning failed: ${error.message}`);
    }
  }
}

export default WebsiteCloner;
