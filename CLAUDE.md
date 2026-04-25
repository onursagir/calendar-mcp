# calendar-mcp

MCP server for macOS Calendar.app — gives LLMs read/write access to calendars via JXA.

## Architecture

- `src/index.ts` — MCP server setup, tool definitions (Zod schemas), stdio transport
- `src/calendar-service.ts` — JXA scripts for each calendar operation
- `src/jxa-runner.ts` — spawns `osascript -l JavaScript` and parses JSON output
- `src/types.ts` — shared TypeScript interfaces

## Build & Run

```sh
npm install
npm run build   # tsc → dist/
npm run dev     # tsx for development
```

## Notes

- macOS only — depends on `osascript` and Calendar.app
- All dates are ISO 8601, converted to JS Date objects inside JXA
- Strings are escaped via `JSON.stringify()` before interpolation into JXA scripts
- Calendar access requires Automation permission in System Settings
