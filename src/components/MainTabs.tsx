"use client";

import AnimatedTabs from "./AnimatedTabs";

const mainTabs = [
  {
    href: "/",
    label: "Leads",
    match: (pathname: string) => pathname === "/" || pathname.startsWith("/leads"),
  },
  {
    href: "/configuration",
    label: "Configuration",
    match: (pathname: string) =>
      pathname.startsWith("/configuration") ||
      pathname.startsWith("/settings") ||
      pathname.startsWith("/template") ||
      pathname.startsWith("/logs"),
  },
];

const configTabs = [
  {
    href: "/configuration",
    label: "Notifications",
    match: (pathname: string) => pathname === "/configuration" || pathname.startsWith("/settings"),
  },
  {
    href: "/configuration/template",
    label: "Email template",
    match: (pathname: string) => pathname.startsWith("/configuration/template") || pathname.startsWith("/template"),
  },
  {
    href: "/configuration/logs",
    label: "Delivery log",
    match: (pathname: string) => pathname.startsWith("/configuration/logs") || pathname.startsWith("/logs"),
  },
];

export function MainTabs() {
  return <AnimatedTabs tabs={mainTabs} label="Dashboard sections" />;
}

export function ConfigTabs() {
  return <AnimatedTabs tabs={configTabs} label="Configuration sections" variant="secondary" />;
}
