import type { LeadStatus } from "@/lib/types";
import LeadExport from "./LeadExport";
import LeadSearchBar from "./LeadSearch";

type OverviewItem = {
  status: LeadStatus;
  createdAt: string;
};

const DAY = 24 * 60 * 60 * 1000;

const tiles: Array<{ key: "total" | LeadStatus; label: string; dot: string }> = [
  { key: "total", label: "Total leads", dot: "dot-total" },
  { key: "new", label: "New", dot: "dot-new" },
  { key: "contacted", label: "Contacted", dot: "dot-contacted" },
  { key: "closed", label: "Closed", dot: "dot-closed" },
];

function dayKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function shortDay(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    day: "numeric",
    month: "short",
  }).format(date);
}

function buildChart(leads: OverviewItem[], now: number) {
  const days = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(now - (29 - index) * DAY);
    return { key: dayKey(date), label: shortDay(date), count: 0 };
  });
  const byKey = new Map(days.map((day) => [day.key, day]));
  for (const lead of leads) {
    const day = byKey.get(dayKey(new Date(lead.createdAt)));
    if (day) day.count += 1;
  }

  const width = 520;
  const height = 150;
  const padX = 8;
  const padY = 14;
  const max = Math.max(1, ...days.map((day) => day.count));
  const points = days.map((day, index) => {
    const x = padX + (index / (days.length - 1)) * (width - padX * 2);
    const y = height - padY - (day.count / max) * (height - padY * 2);
    return { x, y, ...day };
  });

  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const midX = (previous.x + current.x) / 2;
    path += ` C ${midX} ${previous.y}, ${midX} ${current.y}, ${current.x} ${current.y}`;
  }
  const area = `${path} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  return { width, height, path, area, points, days };
}

export default function LeadOverview({
  leads,
  now,
  exportHref,
  exportFilenamePrefix,
  searchPlaceholder,
}: {
  leads: OverviewItem[];
  now: number;
  exportHref?: string;
  exportFilenamePrefix?: string;
  searchPlaceholder?: string;
}) {
  const counts = {
    total: leads.length,
    new: leads.filter((lead) => lead.status === "new").length,
    contacted: leads.filter((lead) => lead.status === "contacted").length,
    closed: leads.filter((lead) => lead.status === "closed").length,
  };

  const recent = leads.filter((lead) => new Date(lead.createdAt).getTime() >= now - 30 * DAY).length;
  const previous = leads.filter((lead) => {
    const time = new Date(lead.createdAt).getTime();
    return time >= now - 60 * DAY && time < now - 30 * DAY;
  }).length;
  const change = previous === 0 ? null : Math.round(((recent - previous) / previous) * 100);
  const chart = buildChart(leads, now);

  return (
    <section className="overview-row" aria-label="Lead overview">
      <div className="overview-card activity-card">
        <div className="overview-head">
          <div>
            <h2>Lead activity</h2>
            <p>New requests over the last 30 days</p>
          </div>
          {change !== null && (
            <span className={`overview-change${change < 0 ? " is-down" : ""}`}>
              {change < 0 ? "↘" : "↗"} {change > 0 ? "+" : ""}
              {change}%
            </span>
          )}
        </div>
        <div className="activity-total">
          <strong>{recent}</strong>
          <span>requests</span>
        </div>
        <svg
          className="activity-chart"
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          role="img"
          aria-label={`Lead requests per day over the last 30 days, ${recent} in total`}
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="activity-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#3533cd" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#3533cd" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((fraction) => (
            <line
              key={fraction}
              x1="0"
              x2={chart.width}
              y1={chart.height * fraction}
              y2={chart.height * fraction}
              stroke="var(--line)"
              strokeDasharray="4 5"
            />
          ))}
          <path d={chart.area} fill="url(#activity-fill)" />
          <path d={chart.path} fill="none" stroke="#3533cd" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          {chart.points
            .filter((point) => point.count > 0)
            .map((point) => (
              <circle key={point.key} cx={point.x} cy={point.y} r="3" fill="var(--surface)" stroke="#3533cd" strokeWidth="2">
                <title>{`${point.label}: ${point.count}`}</title>
              </circle>
            ))}
        </svg>
        <div className="activity-axis">
          <span>{chart.days[0].label}</span>
          <span>{chart.days[14].label}</span>
          <span>{chart.days[29].label}</span>
        </div>
      </div>

      <div className="overview-card">
        <div className="overview-head">
          <div className="overview-title">
            <span className="overview-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path d="M5 19V10M12 19V5M19 19v-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <h2>Overview</h2>
              <p>Current lead status</p>
            </div>
          </div>
          <div className="overview-actions">
            <span className="overview-period">All time</span>
            <LeadExport href={exportHref} filenamePrefix={exportFilenamePrefix} />
          </div>
        </div>

        <div className="overview-tiles">
          {tiles.map((tile) => (
            <div className={`overview-tile tile-${tile.key}`} key={tile.key}>
              <span className="overview-tile-label">
                <span className={`status-dot ${tile.dot}`} />
                {tile.label}
              </span>
              <strong>{counts[tile.key]}</strong>
            </div>
          ))}
        </div>

        <LeadSearchBar placeholder={searchPlaceholder} />
      </div>
    </section>
  );
}
