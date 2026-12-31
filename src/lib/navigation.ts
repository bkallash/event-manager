import {
  IconCalendarEvent,
  IconHistory,
  IconLayoutDashboard,
  IconMapPin,
  IconTicket,
  IconUser,
  IconUsers,
  IconWallet,
} from "@tabler/icons-react";
import type { Role } from "@/core/actor";

type Item = { label: string; href: string; icon: typeof IconUser; roles?: readonly Role[] };

export const navigation: Item[] = [
  { label: "Dashboard", href: "/dashboard", icon: IconLayoutDashboard },
  { label: "Events", href: "/events", icon: IconCalendarEvent },
  { label: "Venues", href: "/venues", icon: IconMapPin },
  { label: "Registrations", href: "/registrations", icon: IconTicket },
  { label: "Users", href: "/users", icon: IconUsers, roles: ["admin"] },
  { label: "Budget Estimator", href: "/budget-estimator", icon: IconWallet, roles: ["admin", "organizer"] },
  { label: "Activity Logs", href: "/activity-logs", icon: IconHistory, roles: ["admin"] },
  { label: "Profile", href: "/profile", icon: IconUser },
];

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function navigationFor(role: Role) {
  return navigation.filter(({ roles }) => !roles || roles.includes(role));
}
