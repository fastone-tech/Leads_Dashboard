"use client";

import { usePathname } from "next/navigation";
import AnimatedTabs from "./AnimatedTabs";

const mainTabs = [
  {
    href: "/",
    label: "Leads",
    match: (pathname: string) =>
      pathname === "/" ||
      pathname.startsWith("/leads") ||
      (pathname.startsWith("/fogm-com") && !pathname.startsWith("/fogm-com/configuration")),
  },
  {
    href: "/configuration",
    label: "Configuration",
    match: (pathname: string) =>
      pathname.startsWith("/configuration") ||
      pathname.startsWith("/fogm-com/configuration") ||
      pathname.startsWith("/settings") ||
      pathname.startsWith("/template") ||
      pathname.startsWith("/logs"),
  },
];

function configTabsFor(pathname: string) {
  const base = pathname.startsWith("/fogm-com") ? "/fogm-com/configuration" : "/configuration";
  return [
    {
      href: base,
      label: "Notifications",
      match: (path: string) => path === base || path.startsWith("/settings"),
    },
    {
      href: `${base}/template`,
      label: "Email template",
      match: (path: string) => path.startsWith(`${base}/template`) || path.startsWith("/template"),
    },
    {
      href: `${base}/logs`,
      label: "Delivery log",
      match: (path: string) => path.startsWith(`${base}/logs`) || path.startsWith("/logs"),
    },
  ];
}

export function MainTabs() {
  const pathname = usePathname();
  const onCom = pathname.startsWith("/fogm-com");
  const tabs = mainTabs.map((tab) => {
    if (tab.label === "Leads") return { ...tab, href: onCom ? "/fogm-com" : "/" };
    if (tab.label === "Configuration") return { ...tab, href: onCom ? "/fogm-com/configuration" : "/configuration" };
    return tab;
  });
  return <AnimatedTabs tabs={tabs} label="Dashboard sections" />;
}

export function ConfigTabs() {
  const pathname = usePathname();
  return <AnimatedTabs tabs={configTabsFor(pathname)} label="Configuration sections" variant="secondary" />;
}
