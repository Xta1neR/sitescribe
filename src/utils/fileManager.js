import fs from 'fs-extra';
import path from 'path';
import logger from './logger.js';

/**
 * File Manager - Handles all file operations
 */
export class FileManager {
  
  static async ensureDir(dirPath) {
    try {
      await fs.ensureDir(dirPath);
      logger.info(`📁 Directory ready: ${dirPath}`);
      return true;
    } catch (error) {
      logger.error(`Failed to create directory ${dirPath}: ${error.message}`);
      return false;
    }
  }

  static async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  static async writeFile(filePath, content) {
    try {
      await fs.writeFile(filePath, content, 'utf8');
      logger.success(`📝 File written: ${filePath}`);
      return true;
    } catch (error) {
      logger.error(`Failed to write file ${filePath}: ${error.message}`);
      return false;
    }
  }

  static async readFile(filePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      return content;
    } catch (error) {
      logger.error(`Failed to read file ${filePath}: ${error.message}`);
      return null;
    }
  }

  static async copyFile(src, dest) {
    try {
      await fs.copy(src, dest);
      logger.success(`📋 File copied: ${src} → ${dest}`);
      return true;
    } catch (error) {
      logger.error(`Failed to copy file: ${error.message}`);
      return false;
    }
  }

  static async getFilesWithExtension(dirPath, extension) {
    try {
      const files = [];
      const items = await fs.readdir(dirPath);
      
      for (const item of items) {
        const itemPath = path.join(dirPath, item);
        const stat = await fs.stat(itemPath);
        
        if (stat.isDirectory()) {
          const subFiles = await this.getFilesWithExtension(itemPath, extension);
          files.push(...subFiles);
        } else if (path.extname(itemPath) === extension) {
          files.push(itemPath);
        }
      }
      
      return files;
    } catch (error) {
      logger.error(`Failed to scan directory ${dirPath}: ${error.message}`);
      return [];
    }
  }

  static generateProjectName(url) {
    try {
      const urlObj = new URL(url);
      const domain = urlObj.hostname.replace(/^www\./, '');
      const timestamp = Date.now();
      return `${domain.replace(/\./g, '-')}-${timestamp}`;
    } catch {
      return `website-clone-${Date.now()}`;
    }
  }

  static async cleanup(paths) {
    for (const filePath of paths) {
      try {
        await fs.remove(filePath);
        logger.info(`🧹 Cleaned up: ${filePath}`);
      } catch (error) {
        logger.warning(`Failed to cleanup ${filePath}: ${error.message}`);
      }
    }
  }

  static formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

export default FileManager;
