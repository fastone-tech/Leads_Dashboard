"use client";

import { usePathname, useRouter } from "next/navigation";
import RoundedSelect from "./RoundedSelect";

const sites = [
  { value: "fogm.ae", label: "fogm.ae" },
  { value: "fogm.com", label: "fogm.com" },
] as const;

type Site = (typeof sites)[number]["value"];

function currentSite(pathname: string): Site {
  return pathname.startsWith("/fogm-com") ? "fogm.com" : "fogm.ae";
}

function sectionPath(pathname: string) {
  if (pathname.startsWith("/fogm-com/configuration/template") || pathname.startsWith("/configuration/template") || pathname.startsWith("/template")) {
    return "/configuration/template";
  }
  if (pathname.startsWith("/fogm-com/configuration/logs") || pathname.startsWith("/configuration/logs") || pathname.startsWith("/logs")) {
    return "/configuration/logs";
  }
  if (pathname.startsWith("/fogm-com/configuration") || pathname.startsWith("/configuration") || pathname.startsWith("/settings")) {
    return "/configuration";
  }
  return "/";
}

function hrefFor(site: Site, pathname: string) {
  const section = sectionPath(pathname);
  if (site === "fogm.com") return section === "/" ? "/fogm-com" : `/fogm-com${section}`;
  return section;
}

export default function SiteSwitcher() {
  const pathname = usePathname();
  const router = useRouter();
  const site = currentSite(pathname);

  return (
    <div className="site-switcher">
      <RoundedSelect
        value={site}
        label="Website"
        options={sites.map((item) => ({ value: item.value, label: item.label }))}
        onChange={(next) => {
          router.push(hrefFor(next, pathname));
        }}
      />
    </div>
  );
}
