import {
  IconCalendarEvent,
  IconHistory,
  IconLayoutDashboard,
  IconMapPin,
  IconTicket,
  IconUser,
  IconWallet,
} from "@tabler/icons-react";

export const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: IconLayoutDashboard },
  { label: "Events", href: "/events", icon: IconCalendarEvent },
  { label: "Venues", href: "/venues", icon: IconMapPin },
  { label: "Registrations", href: "/registrations", icon: IconTicket },
  { label: "Budget Estimator", href: "/budget-estimator", icon: IconWallet },
  { label: "Activity Logs", href: "/activity-logs", icon: IconHistory },
  { label: "Profile", href: "/profile", icon: IconUser },
];

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
