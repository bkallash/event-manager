export const roles = ["admin", "organizer", "attendee"] as const;

export type Role = (typeof roles)[number];

export type Actor = { id: string; name: string; email: string; role: Role };
