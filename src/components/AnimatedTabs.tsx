"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";

type Tab = { href: string; label: string; match: (pathname: string) => boolean };

export default function AnimatedTabs({
  tabs,
  label,
  variant = "primary",
}: {
  tabs: Tab[];
  label: string;
  variant?: "primary" | "secondary";
}) {
  const pathname = usePathname();
  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.match(pathname)),
  );
  const listRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const previous = useRef<{ left: number; width: number } | null>(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    const indicator = indicatorRef.current;
    if (!list || !indicator) return;

    const measure = () => {
      const item = list.querySelectorAll<HTMLElement>("[data-tab]")[activeIndex];
      if (!item) return;
      const next = { left: item.offsetLeft, width: item.offsetWidth };
      const from = previous.current;
      indicator.style.left = `${next.left}px`;
      indicator.style.width = `${next.width}px`;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (from && !reduce && (from.left !== next.left || from.width !== next.width) && indicator.animate) {
        const stretchLeft = Math.min(from.left, next.left);
        const stretchRight = Math.max(from.left + from.width, next.left + next.width);
        indicator.animate(
          [
            { left: `${from.left}px`, width: `${from.width}px` },
            {
              left: `${stretchLeft}px`,
              width: `${stretchRight - stretchLeft}px`,
              offset: 0.45,
            },
            { left: `${next.left}px`, width: `${next.width}px` },
          ],
          { duration: 420, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
        );
      }
      previous.current = next;
      setReady(true);
    };

    measure();
    const observer = new ResizeObserver(() => {
      const item = list.querySelectorAll<HTMLElement>("[data-tab]")[activeIndex];
      if (!item) return;
      const next = { left: item.offsetLeft, width: item.offsetWidth };
      indicator.style.left = `${next.left}px`;
      indicator.style.width = `${next.width}px`;
      previous.current = next;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeIndex]);

  return (
    <div
      ref={listRef}
      className={`segmented segmented-${variant}`}
      role="tablist"
      aria-label={label}
    >
      <span
        ref={indicatorRef}
        className="segmented-indicator"
        aria-hidden="true"
        style={{ opacity: ready ? 1 : 0 }}
      />
      {tabs.map((tab, index) => (
        <Link
          key={tab.href}
          href={tab.href}
          data-tab=""
          role="tab"
          aria-selected={index === activeIndex}
          className="segmented-tab"
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
