import { ArrowUpRight } from '@phosphor-icons/react';
import { content, asset } from './content';
import { MetricTiles, Tabs, useUrlChoice } from './Charts';

const tabLabels: Record<string, string> = {
  transport: 'Transport guide',
  tour: 'Campus tour',
  ambassadors: 'Event coverage',
};

export default function DiviaPostResults({ onProof }: { onProof: (ids: string[]) => void }) {
  const data = content.diviaPostCases;
  const caseIds = data.cases.map((c) => c.id);
  const [selectedId, choose] = useUrlChoice('post', caseIds, caseIds[0]);
  const activeCase = data.cases.find((c) => c.id === selectedId) || data.cases[0];

  return (
    <section className="post-results" aria-labelledby="post-results-title">
      <header className="post-results-heading">
        <p className="caption">{data.snapshot}</p>
        <h4 id="post-results-title">{data.title}</h4>
        <p>{data.context}</p>
      </header>
      <div className="post-switcher-shell">
        <Tabs
          id="divia-post"
          ariaLabel="Divia selected post results"
          values={data.cases.map((c) => ({ id: c.id, label: tabLabels[c.id] || c.name }))}
          value={activeCase.id}
          onChange={choose}
        />
        <article
          id="divia-post-panel"
          role="tabpanel"
          aria-labelledby={`divia-post-${activeCase.id}`}
          tabIndex={0}
          className={`post-case post-case-${activeCase.id}`}
        >
          <div className="post-case-story">
            <h5>{activeCase.title}</h5>
            <p className="post-name">{activeCase.name}</p>
            <p>{activeCase.description}</p>
            <div className="post-cover-gallery">
              {activeCase.platforms.map((p) => (
                <figure key={p.name}>
                  <a
                    href={p.cover.postUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View ${activeCase.name} on ${p.name}`}
                  >
                    <img
                      src={asset(p.cover.file)}
                      alt={p.cover.alt}
                      width={p.cover.width}
                      height={p.cover.height}
                      loading="lazy"
                    />
                  </a>
                  <figcaption>
                    <a
                      className="text-link"
                      href={p.cover.postUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {p.name} post <ArrowUpRight aria-hidden="true" />
                    </a>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="post-cover-note">Original post covers / Divia Unpad TV team content.</p>
          </div>
          <div className="post-platform-list">
            {activeCase.platforms.map((p) => (
              <section key={p.name} aria-label={`${activeCase.name} ${p.name} results`}>
                <div className="post-platform-head">
                  <h6>{p.name}</h6>
                  {'endorsement' in p && p.endorsement && (
                    <span className="endorsement-badge">{p.endorsement}</span>
                  )}
                </div>
                <p className="caption">{p.period}</p>
                <MetricTiles ids={p.metricIds} />
                <button className="text-link" onClick={() => onProof([p.proofId])}>
                  View {p.name} post analytics <ArrowUpRight aria-hidden="true" />
                </button>
              </section>
            ))}
          </div>
        </article>
      </div>
      <p className="post-results-takeaway">{data.takeaway}</p>
    </section>
  );
}
