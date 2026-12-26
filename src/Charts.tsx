import { useEffect, useState } from 'react';
import { content, metric, source, format } from './content';

type Proof = (ids: string[]) => void;

export function useUrlChoice(key: string, values: string[], fallback: string) {
  const read = () => {
    const v = new URLSearchParams(location.search).get(key);
    return v && values.includes(v) ? v : fallback;
  };
  const [value, set] = useState(read);
  useEffect(() => {
    const restore = () => set(read());
    addEventListener('popstate', restore);
    return () => removeEventListener('popstate', restore);
  }, [key]);
  const change = (v: string) => {
    const url = new URL(location.href);
    url.searchParams.set(key, v);
    history.pushState({}, '', url);
    set(v);
  };
  return [value, change] as const;
}

export function Tabs({
  id,
  ariaLabel,
  values,
  value,
  onChange,
}: {
  id: string;
  ariaLabel?: string;
  values: { id: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  const label =
    ariaLabel ||
    (id === 'platform'
      ? 'Divia platform results'
      : id === 'f1'
        ? 'F1 content lab views'
        : 'TIRIZ campaign metrics');
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {values.map((v, i) => (
        <button
          key={v.id}
          id={`${id}-${v.id}`}
          role="tab"
          aria-selected={value === v.id}
          aria-controls={`${id}-panel`}
          tabIndex={value === v.id ? 0 : -1}
          onClick={() => onChange(v.id)}
          onKeyDown={(e) => {
            let j = i;
            if (e.key === 'ArrowRight') j = (i + 1) % values.length;
            else if (e.key === 'ArrowLeft') j = (i + values.length - 1) % values.length;
            else if (e.key === 'Home') j = 0;
            else if (e.key === 'End') j = values.length - 1;
            else return;
            e.preventDefault();
            onChange(values[j].id);
            document.getElementById(`${id}-${values[j].id}`)?.focus();
          }}
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}

function Table({
  summary = 'View data table',
  caption,
  headers,
  rows,
}: {
  summary?: string;
  caption: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <details className="table-alternative">
      <summary>{summary}</summary>
      <div className="table-scroll">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              {headers.map((h) => (
                <th scope="col" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) =>
                  j === 0 ? (
                    <th scope="row" key={j}>
                      {c}
                    </th>
                  ) : (
                    <td key={j}>{c}</td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function MetricTiles({ ids }: { ids: string[] }) {
  return (
    <div className="metric-grid">
      {ids.map((id) => {
        const m = metric(id);
        return (
          <div className="metric" key={id}>
            <strong>{m.display}</strong>
            <span>{m.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function MetricCards({ ids }: { ids: string[] }) {
  return (
    <div className="metric-cards">
      {ids.map((mid) => {
        const m = metric(mid);
        return (
          <div key={mid} className="metric metric-card">
            <strong>{m.display}</strong>
            <span>{m.label}</span>
            <p className="metric-note">{m.note}</p>
          </div>
        );
      })}
    </div>
  );
}

function ProofReference({ id, onProof }: { id: string; onProof: Proof }) {
  return (
    <button className="text-link proof-reference" onClick={() => onProof([id])}>
      {source(id).label} <span aria-hidden="true">↗</span>
    </button>
  );
}

export function PlatformChart({ onProof }: { onProof: Proof }) {
  const [platform, choose] = useUrlChoice('platform', ['instagram', 'tiktok', 'linkedin'], 'instagram');
  const id = platform === 'instagram' ? 'divia-ig' : platform === 'tiktok' ? 'divia-tiktok' : 'divia-linkedin';
  const ids =
    platform === 'instagram'
      ? ['ig-views', 'ig-viewers', 'ig-shares', 'ig-saves']
      : platform === 'tiktok'
        ? ['tt-account-views', 'tt-account-shares', 'tt-net', 'tt-comparison']
        : ['li-launch', 'li-sop', 'li-carousel', 'li-clicks'];
  const baseline =
    platform === 'instagram'
      ? '2,853 followers · 10 Reels (~3.85× follower reach)'
      : platform === 'tiktok'
        ? '4,427 total followers · 60-day account report'
        : '0 → 1 page activation · 15 initial followers (20×–32× launch reach)';
  const takeaway =
    platform === 'instagram'
      ? '10 Reels generated 22K views and reached 11K viewers (~3.85× our 2.8K follower base), alongside 1.1K likes, 133 shares, and 78 saves.'
      : platform === 'tiktok'
        ? 'Even as overall post views cooled (-20.0% vs. prior period) and shares dipped (-23.1%), net follower acquisition accelerated +31.5% (+417 net new followers to 4,427 total)—showing practical campus content converted viewers into followers more efficiently.'
        : 'Launched Divia’s LinkedIn presence from scratch (15 followers). Launch and partnership posts I published reached 490 and 312 organic impressions (20×–32× follower base), while the team’s June 19 career carousel drove 104 slide/post clicks from 160 impressions (65.0% CTR).';

  return (
    <section className="chart-panel platform-chart" aria-labelledby="platform-heading">
      <div className="chart-heading">
        <h4 id="platform-heading">One team. Three different measures.</h4>
        <span className="caption">Divia account &amp; team results</span>
      </div>
      <Tabs
        id="platform"
        ariaLabel="Divia platform results"
        values={[
          { id: 'instagram', label: 'Instagram' },
          { id: 'tiktok', label: 'TikTok' },
          { id: 'linkedin', label: 'LinkedIn' },
        ]}
        value={platform}
        onChange={choose}
      />
      <div id="platform-panel" role="tabpanel" aria-labelledby={`platform-${platform}`} tabIndex={0} className="tab-panel">
        <p className="chart-period">
          {source(id).label} · {baseline}
        </p>
        <MetricCards ids={ids} />
        <p className="chart-takeaway">{takeaway}</p>
        <div className="actions">
          <ProofReference id={id} onProof={onProof} />
          {platform === 'tiktok' && <ProofReference id="divia-tt-overview" onProof={onProof} />}
        </div>
      </div>
    </section>
  );
}

export function AgeChart({ onProof }: { onProof: Proof }) {
  const { audience } = content;
  return (
    <section className="chart-panel age-chart" aria-labelledby="age-heading">
      <div className="chart-heading">
        <h4 id="age-heading">Understand who is following.</h4>
        <span className="caption">
          Instagram follower age &amp; location · {format(audience.followers)} followers
        </span>
      </div>
      <p className="chart-period">May 31-Jul 30, 2026</p>
      <div className="age-rows">
        {audience.rows.map((r) => (
          <div className="age-row" key={r.label}>
            <span className="age-label">{r.label}</span>
            <svg viewBox="0 0 550 24" aria-hidden="true">
              <rect width="550" height="12" y="6" rx="6" className="chart-track" />
              <rect
                width={(r.value / 60) * 550}
                height="12"
                y="6"
                rx="6"
                className={`chart-fill ${r.value === 54 ? 'emphasis' : ''}`}
              />
            </svg>
            <strong>{r.value.toFixed(1)}%</strong>
          </div>
        ))}
      </div>
      <p className="chart-axis">Scale: 0–60% of followers</p>
      <div className="audience-locations" aria-label="Top follower locations">
        <p className="caption">Top cities · 61.0% in Jatinangor &amp; Bandung</p>
        <div className="location-grid">
          {audience.locations.slice(0, 3).map((loc) => (
            <div key={loc.label} className="location-item">
              <strong>{loc.value.toFixed(1)}%</strong>
              <span>{loc.label}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="chart-takeaway">{audience.takeaway}</p>
      <ProofReference id="divia-audience" onProof={onProof} />
    </section>
  );
}

export const tirizOptions = [
  { id: 'tiriz-kol-average', label: 'Creator views' },
  { id: 'tiriz-tt-views', label: 'TikTok views' },
  { id: 'tiriz-ig-reel-views', label: 'IG Reels' },
  { id: 'tiriz-stories', label: 'Stories' },
  { id: 'tiriz-feed-reach', label: 'Feed reach' },
];

const tirizTableIds = [
  'tiriz-kol-average',
  'tiriz-tt-views',
  'tiriz-ig-reel-views',
  'tiriz-stories',
  'tiriz-videos',
  'tiriz-ig-followers',
  'tiriz-tt-followers',
  'tiriz-feed-reach',
];

export function TirizChart({ onProof }: { onProof: Proof }) {
  const [selected, choose] = useUrlChoice(
    'tiriz',
    tirizOptions.map((o) => o.id),
    'tiriz-kol-average'
  );
  const m = metric(selected);
  const target = m.target!;
  const max = Math.max(target, m.value) * 1.16;
  const pct = (m.value / target) * 100;
  const digits =
    selected === 'tiriz-feed-reach' || selected === 'tiriz-tt-views'
      ? 2
      : selected === 'tiriz-kol-average' || selected === 'tiriz-ig-reel-views'
        ? 1
        : 0;
  const takeaway =
    selected === 'tiriz-feed-reach'
      ? 'Static IG feed reach averaged 814.1 accounts per post (81.41% of target)—the sole missed KPI out of 11. Key learning: short-form video (3,003 IG Reels & 3,221 TikTok avg views) and KOLs far outperformed static feeds.'
      : selected === 'tiriz-stories'
        ? '120 Instagram Stories delivered against a target of 40 (300% of target), maintaining daily brand presence across the two-month campaign.'
        : selected === 'tiriz-tt-views'
          ? 'TikTok videos averaged 3,221 views against a 1,500 target (214.73% of target), while also hitting 100% of the +100 follower growth goal.'
          : selected === 'tiriz-ig-reel-views'
            ? 'Instagram Reels averaged 3,003 views (100.1% of target), paired with 100% achievement on the +850 Instagram follower target.'
            : '69,024 views across four local creator videos averaged 17,256 views (1,725.6% of target) with an 8.8% engagement rate—our strongest awareness driver.';

  return (
    <section className="chart-panel tiriz-chart" aria-labelledby="tiriz-chart-heading">
      <div className="chart-heading">
        <h4 id="tiriz-chart-heading">10 of 11 KPIs met or exceeded (90.9%).</h4>
        <span className="caption">
          Oct 1–Nov 30, 2025 · Pancarona team · +850 IG &amp; +100 TikTok followers (100% target)
        </span>
      </div>
      <Tabs id="tiriz" ariaLabel="TIRIZ campaign metrics" values={tirizOptions} value={selected} onChange={choose} />
      <div id="tiriz-panel" role="tabpanel" aria-labelledby={`tiriz-${selected}`} tabIndex={0}>
        <div className="chart-result">
          <strong>{format(m.value)}</strong>
          <span>{m.unit}</span>
          <p>
            {format(pct, digits)}% of target{' '}
            <span className="status-label">{m.value >= target ? 'Target exceeded' : 'Below target · Key learning'}</span>
          </p>
        </div>
        <div className="comparison-bars">
          {[
            { label: 'Target', value: target },
            { label: 'Actual', value: m.value },
          ].map((r, i) => (
            <div className="comparison-row" key={r.label}>
              <span>{r.label}</span>
              <svg viewBox="0 0 700 44" aria-hidden="true">
                <rect x="0" y="8" width="700" height="28" rx="6" className="chart-track" />
                <rect
                  x="0"
                  y="8"
                  width={(r.value / max) * 700}
                  height="28"
                  rx="6"
                  className={i === 0 ? 'chart-target' : 'chart-fill'}
                />
              </svg>
              <strong>{format(r.value)}</strong>
            </div>
          ))}
        </div>
        <p className="chart-axis">
          Separate scale for {m.unit}: 0–{format(max, 0)}
        </p>
        <p className="chart-takeaway">{takeaway}</p>
        <ProofReference id="tiriz-kpi" onProof={onProof} />
        <Table
          summary="View all 8 tracked KPIs"
          caption="TIRIZ campaign, Oct 1-Nov 30, 2025; 10 of 11 KPIs met or exceeded; separate units and scales"
          headers={['Measure', 'Unit', 'Target', 'Actual', '% of target']}
          rows={tirizTableIds.map((id) => {
            const t = metric(id);
            const d =
              id === 'tiriz-feed-reach' || id === 'tiriz-tt-views'
                ? 2
                : id === 'tiriz-kol-average' || id === 'tiriz-ig-reel-views'
                  ? 1
                  : 0;
            return [t.label, t.unit, format(t.target!), format(t.value), `${format((t.value / t.target!) * 100, d)}%`];
          })}
        />
      </div>
    </section>
  );
}

export function F1Chart({ onProof }: { onProof: Proof }) {
  const [view, choose] = useUrlChoice('f1', ['retention', 'platforms'], 'retention');
  const rows = content.f1Experiment.retentionRows;
  const platformIds = ['f1-tt-views', 'f1-tt-likes', 'f1-yt-views', 'f1-yt-hours'];

  return (
    <section className="chart-panel f1-chart" aria-labelledby="f1-chart-heading">
      <div className="chart-heading">
        <h4 id="f1-chart-heading">30–48s hooks outperformed 60s+ cuts by up to 100×.</h4>
        <span className="caption">Retention A/B test · 28 TikToks &amp; 6 YouTube Shorts (Nov–Dec 2026)</span>
      </div>
      <Tabs
        id="f1"
        ariaLabel="F1 content lab analysis"
        values={[
          { id: 'retention', label: 'Retention experiment' },
          { id: 'platforms', label: 'TikTok vs. YouTube' },
        ]}
        value={view}
        onChange={choose}
      />
      <div id="f1-panel" role="tabpanel" aria-labelledby={`f1-${view}`} tabIndex={0} className="tab-panel">
        {view === 'retention' ? (
          <>
            <p className="chart-period">Full-watch completion % &amp; lifetime views across 28 published TikToks</p>
            <div className="f1-rows">
              {rows.map((r) => (
                <div className="f1-row" key={r.label}>
                  <span className="f1-row-label">{r.label}</span>
                  <svg viewBox="0 0 460 24" aria-hidden="true">
                    <rect width="460" height="12" y="6" rx="6" className="chart-track" />
                    <rect
                      width={(r.fullWatch / 45) * 460}
                      height="12"
                      y="6"
                      rx="6"
                      className={`chart-fill ${r.group === 'short' ? 'emphasis' : ''}`}
                    />
                  </svg>
                  <strong className="f1-row-pct">{r.fullWatch.toFixed(1)}%</strong>
                  <span className="f1-row-views">{r.views} views</span>
                </div>
              ))}
            </div>
            <p className="chart-axis">Scale: 0–45% full-watch rate (TikTok Studio Post Audit, Dec 22, 2026)</p>
            <p className="chart-takeaway">
              Short 30–48s animations with an immediate frame-one conflict reached 2.4K–33.0K views (16.1%–39.4% full
              watch), while the Dec 13–17 batch of 62–79s skits stalled at 200–344 views (4.0%–13.8%). Decision: cap
              TikTok scripts under 48 seconds.
            </p>
          </>
        ) : (
          <>
            <p className="chart-period">
              Cross-platform distribution · 28 TikToks (28d) &amp; 6 YouTube Shorts (pilot) · 85.5% aged 18–34 across
              SEA &amp; global F1 fans (MY 22.3%, ID 14.0%, PH 12.9%)
            </p>
            <MetricCards ids={platformIds} />
            <p className="chart-takeaway">
              Fast sub-40s POV humor and pit-lane strategy led TikTok (33.0K &amp; 16.0K views), whereas Circuit Stories
              (Mandalika 1,295 &amp; Monza 1,137) earned 3–5× higher reach on YouTube Shorts alongside 33.1 hours of
              watch time.
            </p>
          </>
        )}
        <ProofReference id="f1-studio-audit" onProof={onProof} />
      </div>
    </section>
  );
}
