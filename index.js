
import { Command } from "commander";
import chatWithAI from "./agent.js";

const program = new Command();

program
  .name("sitescribe-cli")
  .description("Custom AI CLI with website cloning and chat")
  .version("1.0.0");

program
  .command("chat")
  .description("Start chatting with AI in CLI")
  .action(() => {
    chatWithAI();
  });

program.parse(process.argv);