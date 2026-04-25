import { spawn } from "node:child_process";

export function runJxa<T>(script: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const proc = spawn("osascript", ["-l", "JavaScript", "-"], {
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 30_000,
    });

    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (data: Buffer) => {
      stdout += data.toString();
    });

    proc.stderr.on("data", (data: Buffer) => {
      stderr += data.toString();
    });

    proc.on("error", (err) => {
      reject(new Error(`Failed to run osascript: ${err.message}`));
    });

    proc.on("close", (code) => {
      if (code !== 0) {
        const message = stderr.trim() || "Unknown osascript error";
        if (message.includes("Not authorized")) {
          reject(
            new Error(
              "Calendar access denied. Grant access in System Settings > Privacy & Security > Automation."
            )
          );
        } else {
          reject(new Error(`Calendar error: ${message}`));
        }
        return;
      }

      try {
        resolve(JSON.parse(stdout.trim()) as T);
      } catch {
        reject(new Error(`Failed to parse calendar response: ${stdout.trim()}`));
      }
    });

    proc.stdin.write(script);
    proc.stdin.end();
  });
}
