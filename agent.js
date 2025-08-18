import OpenAI from "openai";
import readline from "readline";
import chalk from "chalk";
import ora from "ora";
import { handleWebsiteClone, createFiles } from "./src/tools/websiteCloner.js";
import dotenv from "dotenv";
dotenv.config();

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const tools = [
  {
    type: "function",
    function: {
      name: "clone_website",
      description:
        "Clone a website to local files when the user requests it in natural language.",
      parameters: {
        type: "object",
        properties: {
          url: {
            type: "string",
            description: "The URL of the website to clone.",
          },
          format: {
            type: "string",
            enum: ["HTML+CSS+JS", "React+Tailwind"],
            description:
              "The format to clone the website in. If not specified, the user will be prompted.",
          },
        },
        required: ["url"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_files",
      description:
        "Create or edit files with specified content, such as HTML, CSS, or JavaScript files for an app. Include all files in a single tool call.",
      parameters: {
        type: "object",
        properties: {
          files: {
            type: "array",
            items: {
              type: "object",
              properties: {
                path: {
                  type: "string",
                  description:
                    "The relative file path (e.g., 'index.html', 'src/styles.css').",
                },
                content: {
                  type: "string",
                  description: "The content to write to the file.",
                },
              },
              required: ["path", "content"],
            },
            description: "List of files to create or edit with their contents.",
          },
          directory: {
            type: "string",
            description:
              "The target directory to save the files (relative to current working directory). If not specified, the user will be prompted.",
          },
        },
        required: ["files"],
      },
    },
  },
];

function printWelcome() {
  console.log(
    chalk.hex("#f97315").bold(`

 ____  _ _                      _ _          
/ ___|(_) |_ ___  ___  ___ _ __(_) |__   ___ 
\___ \| | __/ _ \/ __|/ __| '__| | '_ \ / _ \
 ___) | | ||  __/\__ \ (__| |  | | |_) |  __/
|____/|_|\__\___||___/\___|_|  |_|_.__/ \___|
                                                                
                                                                                
                                                                                                                 
        `)
  );
console.log(
  chalk.hex("#f97315").bold(
    "Lets start building your Project. (Type 'exit' to quit)\n"
  )
);}

export default async function chatWithAI() {
  printWelcome();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: chalk.cyan("You > "),
    terminal: true,
  });

  
  const keepAlive = setInterval(() => {}, 1e6);

  let isProcessing = false;

  process.on("unhandledRejection", (reason) => {
    console.error(chalk.red("Unhandled Rejection:"), reason, "\n");
    isProcessing = false;
    rl.resume();
    rl.prompt(true);
  });

  process.on("uncaughtException", (err) => {
    console.error(chalk.red("Uncaught Exception:"), err.message, "\n");
    isProcessing = false;
    rl.resume();
    rl.prompt(true);
  });

  ["SIGTERM", "SIGTSTP", "SIGINT"].forEach((signal) => {
    process.on(signal, () => {
      console.log(chalk.yellow(`Caught ${signal}. Type 'exit' to quit.\n`));
      isProcessing = false;
      rl.resume();
      rl.prompt(true);
    });
  });

  rl.on("line", async (line) => {
    try {
      const input = line.trim();

      if (!input && isProcessing) {
        return;
      }

      if (!input) {
        console.log(chalk.yellow("Please enter a valid command or message.\n"));
        rl.prompt(true);
        return;
      }

      if (input.toLowerCase() === "exit") {
        console.log(chalk.yellow("Good bye Lets meet later, Happy Coding! 👋\n"));
        clearInterval(keepAlive);
        rl.close();
        return;
      }

      if (isProcessing) {
        return;
      }

      isProcessing = true;
      rl.pause(); 

      const spinner = ora("Your Website Clone is being prepared, just wait a bit.").start();

      let response;
      try {
        response = await client.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content:
                "When creating files, include all files (e.g., HTML, CSS, JS) in a single create_files tool call with appropriate paths and contents. Do not split into multiple tool calls.",
            }, 
            { role: "user", content: input },
          ],
          tools,
          tool_choice: "auto",
        });
        spinner.succeed("AI response received.");
      } catch (err) {
        spinner.fail("OpenAI API error.");
        console.error(chalk.red("OpenAI API error:"), err.message, "\n");
        rl.resume();
        isProcessing = false;
        rl.prompt(true);
        return;
      }

      const message = response.choices[0].message;

      if (message.tool_calls) {
        try {
          for (const toolCall of message.tool_calls) {
            if (toolCall.function.name === "clone_website") {
              const args = JSON.parse(toolCall.function.arguments);
              spinner.text = `Running tool: clone_website for ${args.url}`;
              await handleWebsiteClone(args.url, client, args.format);
            } else if (toolCall.function.name === "create_files") {
              const args = JSON.parse(toolCall.function.arguments);
              spinner.text = `Running tool: create_files in directory ${args.directory || "prompted"}`;
              await createFiles(args.files, args.directory);
            }
          }
        } catch (err) {
          spinner.fail("Tool execution error.");
          console.error(chalk.red("Tool error:"), err.message, "\n");
        }
      } else if (message.content) {
        console.log(chalk.magenta("Agent > "), message.content, "\n");
      } else {
        console.log(chalk.yellow("No response from AI. Please try again.\n"));
      }

      isProcessing = false;
      rl.resume(); 
      rl.prompt(true);
    } catch (err) {
      console.error(chalk.red("Error in input processing: "), err.message, "\n");
      isProcessing = false;
      rl.resume();
      rl.prompt(true);
    }
  });

  rl.on("close", () => {
    console.log(chalk.yellow("CLI closed.\n"));
    clearInterval(keepAlive);
    process.exit(0);
  });

  rl.on("error", (err) => {
    console.error(chalk.red("Readline error:"), err.message, "\n");
    isProcessing = false;
    rl.resume();
    rl.prompt(true);
  });

  rl.prompt();
}