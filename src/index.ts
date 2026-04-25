#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  listCalendars,
  listEvents,
  searchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from "./calendar-service.js";

const server = new McpServer({
  name: "calendar-mcp",
  version: "1.0.0",
});

server.tool(
  "list_calendars",
  "List all calendars on this Mac with their names, colors, and writable status",
  async () => {
    const calendars = await listCalendars();
    return {
      content: [{ type: "text", text: JSON.stringify(calendars, null, 2) }],
    };
  }
);

server.tool(
  "list_events",
  "List calendar events within a date range. Returns events sorted by start date.",
  {
    startDate: z
      .string()
      .describe("Start of date range in ISO 8601 format (e.g. 2025-01-15T00:00:00Z)"),
    endDate: z
      .string()
      .describe("End of date range in ISO 8601 format (e.g. 2025-01-16T00:00:00Z)"),
    calendarName: z
      .string()
      .optional()
      .describe("Filter by calendar name. Lists events from all calendars if omitted."),
  },
  async ({ startDate, endDate, calendarName }) => {
    const events = await listEvents(startDate, endDate, calendarName);
    return {
      content: [{ type: "text", text: JSON.stringify(events, null, 2) }],
    };
  }
);

server.tool(
  "search_events",
  "Search for calendar events by keyword. Matches against event title, location, and notes.",
  {
    query: z.string().describe("Search keyword (case-insensitive)"),
    startDate: z
      .string()
      .optional()
      .describe("Start of search range (ISO 8601). Defaults to 30 days ago."),
    endDate: z
      .string()
      .optional()
      .describe("End of search range (ISO 8601). Defaults to 30 days from now."),
    calendarName: z
      .string()
      .optional()
      .describe("Filter by calendar name"),
  },
  async ({ query, startDate, endDate, calendarName }) => {
    const events = await searchEvents(query, startDate, endDate, calendarName);
    return {
      content: [{ type: "text", text: JSON.stringify(events, null, 2) }],
    };
  }
);

server.tool(
  "create_event",
  "Create a new calendar event. Uses the default calendar if no calendar name is specified.",
  {
    summary: z.string().describe("Event title"),
    startDate: z.string().describe("Start date/time in ISO 8601 format"),
    endDate: z.string().describe("End date/time in ISO 8601 format"),
    calendarName: z
      .string()
      .optional()
      .describe("Calendar to add the event to. Uses default calendar if omitted."),
    location: z.string().optional().describe("Event location"),
    description: z.string().optional().describe("Event notes/description"),
    url: z.string().optional().describe("URL associated with the event"),
    alldayEvent: z
      .boolean()
      .optional()
      .describe("Whether this is an all-day event (default: false)"),
  },
  async (params) => {
    const result = await createEvent(params);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "update_event",
  "Update an existing calendar event. Only provided fields will be changed. Use list_events or search_events to find event UIDs.",
  {
    uid: z.string().describe("Event UID to update (from list_events or search_events)"),
    summary: z.string().optional().describe("New event title"),
    startDate: z.string().optional().describe("New start date/time (ISO 8601)"),
    endDate: z.string().optional().describe("New end date/time (ISO 8601)"),
    location: z.string().optional().describe("New location"),
    description: z.string().optional().describe("New notes/description"),
    url: z.string().optional().describe("New URL"),
    alldayEvent: z.boolean().optional().describe("Change all-day status"),
  },
  async ({ uid, ...updates }) => {
    const result = await updateEvent(uid, updates);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

server.tool(
  "delete_event",
  "Delete a calendar event by its UID. Use list_events or search_events to find event UIDs.",
  {
    uid: z.string().describe("Event UID to delete"),
  },
  async ({ uid }) => {
    const result = await deleteEvent(uid);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
