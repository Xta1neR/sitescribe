import { OpenAI } from 'openai';
import logger from '../utils/logger.js';
import config from '../utils/config.js';

/**
 * AI Agent - The brain of our CLI tool
 */
export class AIAgent {
  constructor(tools) {
    this.client = new OpenAI({ apiKey: config.openai.apiKey });
    this.tools = tools;
    this.messages = [];
    this.isRunning = false;
  }

  initialize() {
    const systemPrompt = `You are an AI assistant specialized in website cloning and project generation.
You work using the START, THINK, TOOL, OBSERVE, and OUTPUT pattern.

Available Tools:
- analyzeWebsite(url): Analyzes website structure, detects frameworks, counts assets
- cloneWebsite(url, outputDir): Clones the complete website with all files
- optimizeCode(projectPath): Optimizes and beautifies the cloned code
- generateProject(projectPath): Creates a complete project structure with package.json

CRITICAL RULES:
- ALWAYS use JSON format for responses
- NEVER skip the OBSERVE step after using a tool
- Think through problems step by step

JSON Response Format:
{
  "step": "START | THINK | TOOL | OBSERVE | OUTPUT",
  "content": "your message here",
  "tool_name": "tool name (only for TOOL step)",
  "input": "tool input (only for TOOL step)"
}`;

    this.messages = [{ role: 'system', content: systemPrompt }];
  }

  async processRequest(userRequest) {
    logger.info(`🎯 Processing: ${userRequest}`);
    
    this.messages.push({ role: 'user', content: userRequest });
    this.isRunning = true;
    let stepCount = 0;
    const maxSteps = 25;

    while (this.isRunning && stepCount < maxSteps) {
      try {
        stepCount++;
        await this.processNextStep();
        await this.sleep(1500);
      } catch (error) {
        logger.error(`💥 AI Agent error: ${error.message}`);
        this.isRunning = false;
        break;
      }
    }

    if (stepCount >= maxSteps) {
      logger.warning('⚠️ Maximum steps reached');
    }

    logger.success('✅ AI Agent process completed!');
  }

  async processNextStep() {
    const response = await this.client.chat.completions.create({
      model: config.openai.model,
      messages: this.messages,
      max_tokens: config.openai.maxTokens,
      temperature: config.openai.temperature
    });

    const rawContent = response.choices[0].message.content;
    
    let parsedContent;
    try {
      parsedContent = JSON.parse(rawContent);
    } catch (parseError) {
      logger.error(`🚨 Failed to parse AI response: ${parseError.message}`);
      this.isRunning = false;
      return;
    }

    this.messages.push({
      role: 'assistant',
      content: JSON.stringify(parsedContent)
    });

    await this.handleAIResponse(parsedContent);
  }

  async handleAIResponse(response) {
    switch (response.step) {
      case 'START':
        logger.start(response.content);
        break;
      case 'THINK':
        logger.thinking(response.content);
        break;
      case 'TOOL':
        await this.executeTool(response);
        break;
      case 'OUTPUT':
        logger.output(response.content);
        this.isRunning = false;
        break;
      default:
        logger.warning(`❓ Unknown step type: ${response.step}`);
        break;
    }
  }

  async executeTool(toolRequest) {
    const { tool_name, input } = toolRequest;
    logger.tool(tool_name, input);

    if (!this.tools[tool_name]) {
      const errorMsg = `❌ Tool '${tool_name}' not found`;
      logger.error(errorMsg);
      this.sendObservation(errorMsg);
      return;
    }

    try {
      const result = await this.tools[tool_name](input);
      logger.result(result);
      this.sendObservation(result);
    } catch (error) {
      const errorMsg = `💥 Tool execution failed: ${error.message}`;
      logger.error(errorMsg);
      this.sendObservation(errorMsg);
    }
  }

  sendObservation(content) {
    this.messages.push({
      role: 'developer',
      content: JSON.stringify({ step: 'OBSERVE', content: content })
    });
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default AIAgent;
