export interface CalendarInfo {
  name: string;
  description: string;
  writable: boolean;
  color: [number, number, number];
}

export interface CalendarEvent {
  uid: string;
  calendarName: string;
  summary: string;
  startDate: string;
  endDate: string;
  location: string | null;
  description: string | null;
  url: string | null;
  alldayEvent: boolean;
  status: string;
  recurrence: string | null;
}

export interface CreateEventParams {
  summary: string;
  startDate: string;
  endDate: string;
  calendarName?: string;
  location?: string;
  description?: string;
  url?: string;
  alldayEvent?: boolean;
}

export interface UpdateEventParams {
  summary?: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  description?: string;
  url?: string;
  alldayEvent?: boolean;
}
