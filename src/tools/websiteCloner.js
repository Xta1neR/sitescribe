import puppeteer from "puppeteer";
import axios from "axios";
import * as cheerio from "cheerio";
import fs from "fs-extra";
import inquirer from "inquirer";
import path from "path";
import chalk from "chalk";

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function promptForFormat() {
  try {
    const { format } = await inquirer.prompt([
      {
        type: "list",
        name: "format",
        message: "Select clone format:",
        choices: ["HTML+CSS+JS"], 
        validate: (input) => (input ? true : "Please select a format."),
      },
    ]);
    return format;
  } catch (err) {
    throw new Error(`Failed to prompt for format: ${err.message}`);
  }
}

async function promptForDirectory() {
  try {
    const { directory } = await inquirer.prompt([
      {
        type: "input",
        name: "directory",
        message:
          "Enter the directory to save files (relative to current working directory, e.g., 'project'):",
        default: "project",
        validate: (input) => (input ? true : "Please enter a valid directory."),
      },
    ]);
    return directory;
  } catch (err) {
    throw new Error(`Failed to prompt for directory: ${err.message}`);
  }
}

export async function createFiles(files, directory = null) {
  try {
    let targetDir = directory;
    if (!targetDir) {
      targetDir = await promptForDirectory();
    }
    targetDir = path.resolve(process.cwd(), targetDir);
    await fs.ensureDir(targetDir);
    for (const file of files) {
      const filePath = path.join(targetDir, file.path);
      await fs.writeFile(filePath, file.content);
      console.log(chalk.green(`✅ File created: ${filePath}\n`));
    }
    console.log(chalk.cyan("File creation complete. You can continue chatting.\n"));
  } catch (err) {
    console.error(chalk.red("❌ File creation failed: "), err.message, "\n");
  }
}

export async function handleWebsiteClone(url, openaiClient, format = null) {
  try {
    let selectedFormat = format;
    if (!selectedFormat) {
      selectedFormat = await promptForFormat();
    }
    console.log(chalk.yellow(`🔍 Cloning ${url} as ${selectedFormat}...\n`));
    let normalizedUrl;
    try {
      normalizedUrl = new URL(url).href;
    } catch (err) {
      throw new Error(`Invalid URL: ${url}`);
    }
    const folderName = new URL(normalizedUrl).hostname.replace(/\W/g, "_");
    const outputDir = path.join(process.cwd(), folderName);
    await fs.ensureDir(outputDir);

    
    try {
      const browser = await puppeteer.launch({ headless: true });
      const page = await browser.newPage();
      await page.setUserAgent("Mozilla/5.0 (compatible; MyAICloner/1.0)");
      await Promise.race([
        page.goto(normalizedUrl, { waitUntil: "networkidle2", timeout: 30000 }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Page load timed out")), 60000)
        ),
      ]);

      
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await delay(5000); 

      const html = await page.content();
      await browser.close();
      await fs.writeFile(path.join(outputDir, "index.html"), html);

      let $ = cheerio.load(html);
      const assetDir = path.join(outputDir, "assets");
      await fs.ensureDir(assetDir);

      const downloadAndRewrite = async (elements, attr) => {
        for (const el of elements) {
          let src = $(el).attr(attr);
          if (src && !src.startsWith("data:") && !src.startsWith("#")) {
            if (!src.startsWith("http")) {
              src = new URL(src, normalizedUrl).href;
            }
            const filename = path.basename(new URL(src).pathname);
            const localPath = path.join("assets", filename);
            try {
              const assetRes = await axios.get(src, { responseType: "arraybuffer" });
              await fs.writeFile(path.join(assetDir, filename), assetRes.data);
              $(el).attr(attr, localPath);
            } catch (err) {
              console.warn(chalk.yellow(`⚠️ Failed to download ${src}: ${err.message}\n`));
            }
          }
        }
      };

      await downloadAndRewrite($("img"), "src");
      await downloadAndRewrite($("script[src]"), "src");
      await downloadAndRewrite($("link[rel='stylesheet']"), "href");
      await downloadAndRewrite($("link[rel='icon'], link[rel='shortcut icon']"), "href");

      
      await downloadAndRewrite($("video"), "src");
      await downloadAndRewrite($("video source"), "src");

      const updatedHtml = $.html();
      await fs.writeFile(path.join(outputDir, "index.html"), updatedHtml);
      console.log(chalk.green(`✅ Full site cloned (with assets) to ${outputDir}/index.html\n`));
    } catch (err) {
      throw new Error(`Failed to clone in HTML+CSS+JS format: ${err.message}`);
    }

    console.log(chalk.cyan("Cloning complete. You can continue chatting.\n"));
  } catch (err) {
    console.error(chalk.red("❌ Clone failed: "), err.message, "\n");
  }
  return;
}