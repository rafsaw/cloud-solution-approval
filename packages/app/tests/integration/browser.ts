import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { run } from "./process";

const agentBrowserBin = fileURLToPath(new URL("../../../../node_modules/.bin/agent-browser", import.meta.url));

/**
 * A headless browser driven through the `agent-browser` CLI. Every instance has its own session (own
 * daemon and browser), so runs never share state. Call `close()` when done.
 */
export class Browser {
  private readonly session = `csa-it-${randomUUID()}`;

  /** Runs one agent-browser command in this session and returns its trimmed stdout. */
  async exec(...args: string[]): Promise<string> {
    return (await run(agentBrowserBin, ["--session", this.session, ...args], { timeoutMs: 60_000 })).trim();
  }

  async open(url: string): Promise<void> {
    await this.exec("open", url);
  }

  /** Visible text of the first element matching the CSS selector. */
  text(selector = "body"): Promise<string> {
    return this.exec("get", "text", selector);
  }

  url(): Promise<string> {
    return this.exec("get", "url");
  }

  title(): Promise<string> {
    return this.exec("get", "title");
  }

  /** Clicks the element with the given ARIA role and accessible name. */
  async clickRole(role: string, name: string): Promise<void> {
    await this.exec("find", "role", role, "click", "--name", name);
  }

  async waitForUrl(pattern: string): Promise<void> {
    await this.exec("wait", "--url", pattern);
  }

  /** Waits until the text appears, e.g. when streamed content replaces a Suspense fallback. */
  async waitForText(text: string): Promise<void> {
    await this.exec("wait", "--text", text);
  }

  /** Number of elements matching the CSS selector. */
  async count(selector: string): Promise<number> {
    return Number(await this.exec("get", "count", selector));
  }

  /** Page errors (uncaught exceptions) collected since the page was opened. */
  errors(): Promise<string> {
    return this.exec("errors");
  }

  async close(): Promise<void> {
    await this.exec("close");
  }
}
