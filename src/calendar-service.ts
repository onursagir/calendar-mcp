import { runJxa } from "./jxa-runner.js";
import type {
  CalendarInfo,
  CalendarEvent,
  CreateEventParams,
  UpdateEventParams,
} from "./types.js";

function escapeForJxa(value: string): string {
  return JSON.stringify(value);
}

export async function listCalendars(): Promise<CalendarInfo[]> {
  return runJxa<CalendarInfo[]>(`
    var app = Application("Calendar");
    var n = app.calendars.length;
    var names = app.calendars.name();
    var descs = app.calendars.description();
    var writable = app.calendars.writable();
    var colors = app.calendars.color();
    var result = [];
    for (var i = 0; i < n; i++) {
      result.push({
        name: names[i],
        description: descs[i] || "",
        writable: writable[i],
        color: colors[i]
      });
    }
    JSON.stringify(result);
  `);
}

export async function listEvents(
  startDate: string,
  endDate: string,
  calendarName?: string
): Promise<CalendarEvent[]> {
  const calFilter = calendarName
    ? `var cals = [app.calendars.whose({name: ${escapeForJxa(calendarName)}})[0]];
       if (!cals[0]) { JSON.stringify({error: "Calendar not found: " + ${escapeForJxa(calendarName)}}); throw new Error("stop"); }`
    : `var cals = app.calendars();`;

  return runJxa<CalendarEvent[]>(`
    var app = Application("Calendar");
    ${calFilter}
    var start = new Date(${escapeForJxa(startDate)});
    var end = new Date(${escapeForJxa(endDate)});
    var result = [];
    for (var ci = 0; ci < cals.length; ci++) {
      try {
        var cal = cals[ci];
        var calName = cal.name();
        var evts = cal.events.whose({_and: [
          {startDate: {_greaterThanEquals: start}},
          {startDate: {_lessThanEquals: end}}
        ]})();
        for (var i = 0; i < evts.length; i++) {
          var e = evts[i];
          result.push({
            uid: e.uid(),
            calendarName: calName,
            summary: e.summary(),
            startDate: e.startDate().toISOString(),
            endDate: e.endDate().toISOString(),
            location: e.location() || null,
            description: e.description() || null,
            url: e.url() || null,
            alldayEvent: e.alldayEvent(),
            status: e.status(),
            recurrence: e.recurrence() || null
          });
        }
      } catch(err) {}
    }
    result.sort(function(a, b) { return new Date(a.startDate) - new Date(b.startDate); });
    JSON.stringify(result);
  `);
}

export async function searchEvents(
  query: string,
  startDate?: string,
  endDate?: string,
  calendarName?: string
): Promise<CalendarEvent[]> {
  const now = new Date();
  const defaultStart = new Date(now);
  defaultStart.setDate(defaultStart.getDate() - 30);
  const defaultEnd = new Date(now);
  defaultEnd.setDate(defaultEnd.getDate() + 30);

  const start = startDate || defaultStart.toISOString();
  const end = endDate || defaultEnd.toISOString();

  const calFilter = calendarName
    ? `var cals = [app.calendars.whose({name: ${escapeForJxa(calendarName)}})[0]];`
    : `var cals = app.calendars();`;

  return runJxa<CalendarEvent[]>(`
    var app = Application("Calendar");
    ${calFilter}
    var start = new Date(${escapeForJxa(start)});
    var end = new Date(${escapeForJxa(end)});
    var query = ${escapeForJxa(query)}.toLowerCase();
    var result = [];
    for (var ci = 0; ci < cals.length; ci++) {
      try {
        var cal = cals[ci];
        var calName = cal.name();
        var evts = cal.events.whose({_and: [
          {startDate: {_greaterThanEquals: start}},
          {startDate: {_lessThanEquals: end}}
        ]})();
        for (var i = 0; i < evts.length; i++) {
          var e = evts[i];
          var summary = e.summary() || "";
          var location = e.location() || "";
          var description = e.description() || "";
          if (summary.toLowerCase().indexOf(query) !== -1 ||
              location.toLowerCase().indexOf(query) !== -1 ||
              description.toLowerCase().indexOf(query) !== -1) {
            result.push({
              uid: e.uid(),
              calendarName: calName,
              summary: summary,
              startDate: e.startDate().toISOString(),
              endDate: e.endDate().toISOString(),
              location: location || null,
              description: description || null,
              url: e.url() || null,
              alldayEvent: e.alldayEvent(),
              status: e.status(),
              recurrence: e.recurrence() || null
            });
          }
        }
      } catch(err) {}
    }
    result.sort(function(a, b) { return new Date(a.startDate) - new Date(b.startDate); });
    JSON.stringify(result);
  `);
}

export async function createEvent(
  params: CreateEventParams
): Promise<{ uid: string; summary: string; startDate: string; endDate: string }> {
  const calLookup = params.calendarName
    ? `var cal = app.calendars.whose({name: ${escapeForJxa(params.calendarName)}})[0];
       if (!cal) throw new Error("Calendar not found: " + ${escapeForJxa(params.calendarName)});`
    : `var cal = app.defaultCalendar();`;

  return runJxa(`
    var app = Application("Calendar");
    ${calLookup}
    var evt = app.Event({
      summary: ${escapeForJxa(params.summary)},
      startDate: new Date(${escapeForJxa(params.startDate)}),
      endDate: new Date(${escapeForJxa(params.endDate)}),
      location: ${escapeForJxa(params.location || "")},
      description: ${escapeForJxa(params.description || "")},
      url: ${escapeForJxa(params.url || "")},
      alldayEvent: ${params.alldayEvent ? "true" : "false"}
    });
    cal.events.push(evt);
    JSON.stringify({
      uid: evt.uid(),
      summary: evt.summary(),
      startDate: evt.startDate().toISOString(),
      endDate: evt.endDate().toISOString()
    });
  `);
}

export async function updateEvent(
  uid: string,
  updates: UpdateEventParams
): Promise<{ uid: string; summary: string; startDate: string; endDate: string }> {
  const assignments: string[] = [];
  if (updates.summary !== undefined)
    assignments.push(`e.summary = ${escapeForJxa(updates.summary)};`);
  if (updates.startDate !== undefined)
    assignments.push(`e.startDate = new Date(${escapeForJxa(updates.startDate)});`);
  if (updates.endDate !== undefined)
    assignments.push(`e.endDate = new Date(${escapeForJxa(updates.endDate)});`);
  if (updates.location !== undefined)
    assignments.push(`e.location = ${escapeForJxa(updates.location)};`);
  if (updates.description !== undefined)
    assignments.push(`e.description = ${escapeForJxa(updates.description)};`);
  if (updates.url !== undefined)
    assignments.push(`e.url = ${escapeForJxa(updates.url)};`);
  if (updates.alldayEvent !== undefined)
    assignments.push(`e.alldayEvent = ${updates.alldayEvent ? "true" : "false"};`);

  if (assignments.length === 0) {
    throw new Error("No fields to update");
  }

  return runJxa(`
    var app = Application("Calendar");
    var cals = app.calendars();
    var found = false;
    var result = null;
    for (var ci = 0; ci < cals.length; ci++) {
      try {
        var evts = cals[ci].events.whose({uid: ${escapeForJxa(uid)}})();
        if (evts.length > 0) {
          var e = evts[0];
          ${assignments.join("\n          ")}
          result = {
            uid: e.uid(),
            summary: e.summary(),
            startDate: e.startDate().toISOString(),
            endDate: e.endDate().toISOString()
          };
          found = true;
          break;
        }
      } catch(err) {}
    }
    if (!found) throw new Error("Event not found: ${uid.replace(/[\\'"]/g, "")}");
    JSON.stringify(result);
  `);
}

export async function deleteEvent(
  uid: string
): Promise<{ deleted: boolean; uid: string }> {
  return runJxa(`
    var app = Application("Calendar");
    var cals = app.calendars();
    var found = false;
    for (var ci = 0; ci < cals.length; ci++) {
      try {
        var evts = cals[ci].events.whose({uid: ${escapeForJxa(uid)}})();
        if (evts.length > 0) {
          app.delete(evts[0]);
          found = true;
          break;
        }
      } catch(err) {}
    }
    if (!found) throw new Error("Event not found: ${uid.replace(/[\\'"]/g, "")}");
    JSON.stringify({deleted: true, uid: ${escapeForJxa(uid)}});
  `);
}
