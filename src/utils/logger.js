import chalk from 'chalk';
import ora from 'ora';

class Logger {
  constructor() {
    this.spinner = null;
  }

  success(message) {
    console.log(chalk.green('✅'), message);
  }

  error(message) {
    console.log(chalk.red('❌'), message);
  }

  warning(message) {
    console.log(chalk.yellow('⚠️'), message);
  }

  info(message) {
    console.log(chalk.blue('ℹ️'), message);
  }

  thinking(message) {
    console.log(chalk.yellow('\t🧠'), message);
  }

  start(message) {
    console.log(chalk.green('🔥'), message);
  }

  tool(toolName, input) {
    const inputStr = typeof input === 'object' ? JSON.stringify(input) : input;
    console.log(chalk.cyan(`🛠️  ${toolName}(${inputStr})`));
  }

  result(message) {
    console.log(chalk.blue('📊 Result:'), message);
  }

  output(message) {
    console.log(chalk.green.bold('\n🎉 Final Result:'));
    console.log(chalk.white(message));
  }

  startSpinner(message) {
    this.spinner = ora(message).start();
    return this.spinner;
  }

  stopSpinner(message) {
    if (this.spinner) {
      this.spinner.succeed(message);
      this.spinner = null;
    }
  }

  failSpinner(message) {
    if (this.spinner) {
      this.spinner.fail(message);
      this.spinner = null;
    }
  }
}

export default new Logger();
