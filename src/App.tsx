import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LazyMotion, domAnimation, m, MotionConfig } from 'motion/react';
import { ArrowUpRight, ArrowRight, List, X, Copy, Check } from '@phosphor-icons/react';
import { content, projects, experiences, source, asset, media, metric, type Project } from './content';
import { PlatformChart, AgeChart, TirizChart, F1Chart, MetricTiles } from './Charts';
import DiviaPostResults from './DiviaPostResults';

const out = { target: '_blank', rel: 'noopener noreferrer' };
const navLinks = [
  { id: 'profile', name: 'Profile' },
  { id: 'projects', name: 'Projects' },
  { id: 'experience', name: 'Experience' },
  { id: 'skills', name: 'Skills' },
  { id: 'contact', name: 'Contact' },
];

export function Photo({
  id,
  alt,
  priority = false,
  className = '',
}: {
  id: string;
  alt: string;
  priority?: boolean;
  className?: string;
}) {
  const img = media(id);
  return (
    <img
      className={className}
      src={asset(img.src)}
      srcSet={img.variants.map((v) => `${asset(v.src)} ${v.width}w`).join(', ')}
      sizes={
        id === 'portrait'
          ? '(max-width: 767px) 90vw, 480px'
          : '(max-width: 767px) 90vw, (max-width: 1200px) 50vw, 600px'
      }
      width={img.width}
      height={img.height}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
    />
  );
}

function Reveal({
  children,
  enabled,
  className = '',
}: {
  children: ReactNode;
  enabled: boolean;
  className?: string;
}) {
  return (
    <m.div
      className={`reveal ${className}`}
      initial={enabled ? { opacity: 0, y: 20 } : false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      animate={!enabled ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: enabled ? 0.55 : 0, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </m.div>
  );
}

function Documents({ className = '' }: { className?: string }) {
  return (
    <div className={`actions ${className}`}>
      <a className="text-link" href={asset(content.profile.cv)} {...out}>
        View CV <ArrowUpRight aria-hidden="true" />
      </a>
      <a className="text-link" href={asset(content.profile.portfolio)} {...out}>
        Portfolio PDF <ArrowUpRight aria-hidden="true" />
      </a>
    </div>
  );
}

function ProofDialog({ ids, close }: { ids: string[] | null; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const [selected, select] = useState('');

  useEffect(() => {
    if (!ids) return;
    select(ids[0]);
    returnTo.current = document.activeElement as HTMLElement;
    ref.current?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      ref.current?.close();
      document.body.style.overflow = '';
      returnTo.current?.focus({ preventScroll: true });
    };
  }, [ids]);

  const evidence = selected ? source(selected) : ids ? source(ids[0]) : null;
  const showSeparateExcerpt = Boolean(evidence?.excerpt && evidence.excerpt !== evidence.file);

  return (
    <dialog
      ref={ref}
      aria-labelledby="proof-title"
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return;
        const nodes = [
          ...e.currentTarget.querySelectorAll<HTMLElement>('button,a[href],[tabindex="0"]'),
        ].filter((el) => el.offsetWidth > 0 || el.offsetHeight > 0);
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className="proof-dialog"
    >
      <div className="dialog-top">
        <div>
          <span className="caption">Original work &amp; evidence</span>
          <h2 id="proof-title">View proof</h2>
        </div>
        <button className="icon-button close-dialog" autoFocus onClick={close} aria-label="Close proof">
          <X size={24} />
        </button>
      </div>
      <div className="dialog-content">
        {ids && ids.length > 1 && (
          <div className="proof-choices" aria-label="Select evidence">
            {ids.map((id) => (
              <button key={id} aria-pressed={selected === id} onClick={() => select(id)}>
                {source(id).label.split(' · ')[0]}
              </button>
            ))}
          </div>
        )}
        {evidence && (
          <>
            <h3>{evidence.label}</h3>
            <p className="proof-context">{evidence.context}</p>
            {evidence.metricIds ? (
              <div className="proof-excerpt">
                <dl>
                  {evidence.metricIds.map((id) => (
                    <div key={id}>
                      <dt>{metric(id).label}</dt>
                      <dd>{metric(id).display}</dd>
                    </div>
                  ))}
                </dl>
                {evidence.id === 'divia-tt-overview' && (
                  <p>Post views: 20.0% lower. Shares: 23.1% lower than the comparison period.</p>
                )}
              </div>
            ) : (
              <div className="proof-image-wrap">
                <img src={asset(evidence.file)} alt={evidence.alt} width={evidence.width} height={evidence.height} />
              </div>
            )}
            <div className="actions">
              <a className="text-link" href={asset(evidence.file)} {...out}>
                {evidence.metricIds ? 'Open metric excerpt' : 'Open full-size image'}{' '}
                <ArrowUpRight aria-hidden="true" />
              </a>
              {showSeparateExcerpt && evidence.excerpt && (
                <a className="text-link" href={asset(evidence.excerpt)} {...out}>
                  View export excerpt <ArrowUpRight aria-hidden="true" />
                </a>
              )}
              {evidence.url && (
                <a className="text-link" href={evidence.url} {...out}>
                  {evidence.urlLabel || 'View published work'} <ArrowUpRight aria-hidden="true" />
                </a>
              )}
              {evidence.download && (
                <a className="text-link" href={asset(evidence.download)} {...out}>
                  {evidence.downloadLabel || 'Open source document'} <ArrowUpRight aria-hidden="true" />
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function ProjectHead({ project: p }: { project: Project }) {
  return (
    <div className="project-heading">
      <div className={`project-brand ${p.id}`}>
        <img src={asset(p.logo)} alt={p.logoAlt} width={p.logoWidth} height={p.logoHeight} loading="lazy" />
        <span>{p.name}</span>
      </div>
      <p className="project-meta">
        {p.category}
        <span>{p.period}</span>
      </p>
      <h3>{p.headline}</h3>
    </div>
  );
}

function ProjectNotes({ project: p }: { project: Project }) {
  return (
    <dl className="project-notes">
      <div>
        <dt>My role</dt>
        <dd>{p.contribution}</dd>
      </div>
      <div>
        <dt>Key takeaway</dt>
        <dd>{p.takeaway}</dd>
      </div>
    </dl>
  );
}

export default function App() {
  const [reduce, setReduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [menu, setMenu] = useState(false);
  const [proof, setProof] = useState<string[] | null>(null);
  const [activeSection, setActiveSection] = useState('profile');
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const copyTimer = useRef<number | null>(null);
  const motion = !reduce;

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduce(query.matches);
    query.addEventListener('change', sync);
    sync();
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.motion = motion ? 'on' : 'off';
  }, [motion]);

  useEffect(() => {
    const cancel = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menu) {
        setMenu(false);
        menuRef.current?.focus();
      }
    };
    addEventListener('keydown', cancel);
    return () => removeEventListener('keydown', cancel);
  }, [menu]);

  useEffect(() => {
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' }));
    }
  }, []);

  useEffect(() => {
    const sections = navLinks
      .map((l) => document.getElementById(l.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0 }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(content.profile.email);
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const input = document.createElement('textarea');
      input.value = content.profile.email;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion={motion ? 'user' : 'always'}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <div className="nav-shell">
            <a className="nav-brand" href="#profile">
              Raihan<span className="nav-subtitle">Portfolio</span>
            </a>
            <nav id="navigation" className={menu ? 'navigation open' : 'navigation'} aria-label="Main navigation">
              {navLinks.map((l) => (
                <a
                  key={l.id}
                  href={`#${l.id}`}
                  aria-current={activeSection === l.id ? 'location' : undefined}
                  onClick={() => setMenu(false)}
                >
                  {l.name}
                </a>
              ))}
            </nav>
            <div className="nav-controls">
              <button
                ref={menuRef}
                className="icon-button menu-toggle"
                aria-label={menu ? 'Close menu' : 'Open menu'}
                aria-expanded={menu}
                aria-controls="navigation"
                onClick={() => setMenu(!menu)}
              >
                {menu ? <X size={23} /> : <List size={23} />}
              </button>
            </div>
          </div>
        </header>

        <main id="main">
          <section id="profile" className="profile-section">
            <div className="container hero-grid">
              <div className="hero-copy">
                <p className="hero-position">
                  Marketing communication.
                  <br />
                  Content strategy. Public relations.
                </p>
                <h1>
                  Muhammad
                  <br />
                  Raihan Ramadhan.
                </h1>
                <p className="hero-intro">{content.profile.intro}</p>
                <div className="actions">
                  <a className="button primary" href="#projects">
                    Explore my work <ArrowRight aria-hidden="true" />
                  </a>
                  <Documents />
                </div>
                <p className="education">{content.profile.education}</p>
              </div>
              <figure className="hero-portrait">
                <Photo
                  id="portrait"
                  alt="Muhammad Raihan Ramadhan standing outside the Faculty of Communication Sciences, Universitas Padjadjaran."
                  priority
                />
                <figcaption>Audience first. Stories with purpose.</figcaption>
              </figure>
            </div>
            <div className="container work-index">
              <span className="work-index-label">Selected work</span>
              <div className="work-index-grid">
                {projects.map((p) => (
                  <a href={`#${p.id}`} key={p.id} className="work-index-item">
                    <span className="work-index-title">
                      {p.name}
                      <ArrowUpRight aria-hidden="true" />
                    </span>
                    <span className="work-index-metric">{p.summaryMetric}</span>
                  </a>
                ))}
              </div>
            </div>
          </section>

          <div className="chapter-bridge into-dark" aria-hidden="true" />

          <section id="projects" className="projects-section dark-chapter">
            <div className="container">
              <Reveal enabled={motion} className="chapter-heading">
                <p className="section-label">Selected projects</p>
                <h2>
                  Real work.
                  <br />
                  <span>Clearer perspectives.</span>
                </h2>
                <p>
                  From campus media to client campaigns,
                  <br className="desktop-only" /> a closer look at the thinking and the results.
                </p>
              </Reveal>

              <article id="divia" className="project divia-project">
                <Reveal enabled={motion}>
                  <ProjectHead project={projects[0]} />
                </Reveal>
                <Reveal enabled={motion} className="divia-canvas">
                  <figure>
                    <button
                      className="media-proof"
                      onClick={() => setProof(['divia-ig-transport'])}
                      aria-label="View Divia campus transport carousel proof"
                    >
                      <Photo id="divia" alt={projects[0].sampleAlt} />
                    </button>
                    <figcaption>{projects[0].sampleCaption}</figcaption>
                  </figure>
                  <div className="feature-result">
                    <strong>
                      401.1<span>K</span>
                    </strong>
                    <p>
                      TikTok post views &amp;
                      <br />
                      cross-platform reach.
                    </p>
                    <ul className="feature-submetrics">
                      <li>
                        <b>+31.5%</b> faster TikTok follower growth (+417 net)
                      </li>
                      <li>
                        <b>3.85×</b> follower-base reach on IG Reels (22K views)
                      </li>
                      <li>
                        <b>0 → 1</b> LinkedIn activation (490 top impr.)
                      </li>
                    </ul>
                    <span className="caption">Jun–Jul 2026 / Divia three-person marketing team</span>
                  </div>
                </Reveal>
                <Reveal enabled={motion} className="project-story">
                  <p>{projects[0].narrative}</p>
                  <ProjectNotes project={projects[0]} />
                  <button className="text-link" onClick={() => setProof(projects[0].sourceIds)}>
                    View project proof <ArrowUpRight aria-hidden="true" />
                  </button>
                </Reveal>
                <Reveal enabled={motion}>
                  <DiviaPostResults onProof={setProof} />
                </Reveal>
                <Reveal enabled={motion}>
                  <PlatformChart onProof={setProof} />
                </Reveal>
                <Reveal enabled={motion}>
                  <AgeChart onProof={setProof} />
                </Reveal>
              </article>

              <article id="tiriz" className="project tiriz-project">
                <Reveal enabled={motion}>
                  <ProjectHead project={projects[1]} />
                </Reveal>
                <Reveal enabled={motion} className="tiriz-canvas">
                  <div className="activation-copy">
                    <h4>
                      10 of 11 KPIs met—
                      <br />
                      from Reels to campus booth.
                    </h4>
                    <p>{projects[1].narrative}</p>
                    <ProjectNotes project={projects[1]} />
                    <button className="text-link" onClick={() => setProof(projects[1].sourceIds)}>
                      View project proof <ArrowUpRight aria-hidden="true" />
                    </button>
                  </div>
                  <figure>
                    <button
                      className="media-proof"
                      onClick={() => setProof(['tiriz-booth'])}
                      aria-label="View TIRIZ activation photo"
                    >
                      <Photo id="tiriz" alt={projects[1].sampleAlt} />
                    </button>
                    <figcaption>{projects[1].sampleCaption}</figcaption>
                  </figure>
                </Reveal>
                <Reveal enabled={motion}>
                  <TirizChart onProof={setProof} />
                </Reveal>
                <Reveal enabled={motion} className="creator-results">
                  <div>
                    <h4>
                      Creators &amp; organic video
                      <br />
                      drove breakout reach.
                    </h4>
                    <span className="caption">Four KOL pieces + top organic Reel / Pancarona team campaign</span>
                  </div>
                  <MetricTiles ids={['tiriz-kol-views', 'tiriz-kol-er', 'tiriz-organic-top']} />
                  <div className="actions">
                    <button className="text-link" onClick={() => setProof(['tiriz-kol'])}>
                      Campaign report, page 9 <ArrowUpRight aria-hidden="true" />
                    </button>
                    <a className="text-link" href={asset(content.profile.campaignReport)} {...out}>
                      Full TIRIZ report <ArrowUpRight aria-hidden="true" />
                    </a>
                  </div>
                </Reveal>
              </article>

              <article id="cakradata" className="project cakradata-project">
                <Reveal enabled={motion}>
                  <ProjectHead project={projects[2]} />
                </Reveal>
                <Reveal enabled={motion} className="cakradata-canvas">
                  <figure>
                    <button
                      className="media-proof"
                      onClick={() => setProof(['cakradata'])}
                      aria-label="View Cakradata content sample"
                    >
                      <Photo id="cakradata" alt={projects[2].sampleAlt} />
                    </button>
                    <figcaption>{projects[2].sampleCaption}</figcaption>
                  </figure>
                  <div className="cakradata-copy">
                    <p>{projects[2].narrative}</p>
                    <MetricTiles ids={['cakradata-tiktok-top', 'cakradata-oncam-top']} />
                    <ProjectNotes project={projects[2]} />
                    <p className="caption">Verified TikTok feed highlights from the January–February 2025 internship.</p>
                    <button className="text-link" onClick={() => setProof(['cakradata'])}>
                      View project proof <ArrowUpRight aria-hidden="true" />
                    </button>
                  </div>
                </Reveal>
              </article>

              <article id="f1" className="project f1-project">
                <Reveal enabled={motion}>
                  <ProjectHead project={projects[3]} />
                </Reveal>
                <Reveal enabled={motion} className="divia-canvas f1-canvas">
                  <figure>
                    <button
                      className="media-proof"
                      onClick={() => setProof(['f1-channel'])}
                      aria-label="View @allyouneedtoknowf1 TikTok profile proof"
                    >
                      <Photo id="f1" alt={projects[3].sampleAlt} />
                    </button>
                    <figcaption>{projects[3].sampleCaption}</figcaption>
                  </figure>
                  <div className="feature-result">
                    <strong>
                      83.3<span>K</span>
                    </strong>
                    <p>
                      TikTok 28-day views &amp;
                      <br />
                      96.1% For You discovery.
                    </p>
                    <ul className="feature-submetrics">
                      <li>
                        <b>96.1%</b> For You discovery from a zero-follower start
                      </li>
                      <li>
                        <b>33.0K</b> top video views (39.4% full-watch rate)
                      </li>
                      <li>
                        <b>8,097</b> YouTube Shorts views (33.1h watch time)
                      </li>
                    </ul>
                    <span className="caption">Nov–Dec 2026 / Solo AI-assisted 3D content lab (28 TikToks)</span>
                  </div>
                </Reveal>
                <Reveal enabled={motion} className="project-story">
                  <p>{projects[3].narrative}</p>
                  <ProjectNotes project={projects[3]} />
                  <div className="actions">
                    <button className="text-link" onClick={() => setProof(projects[3].sourceIds)}>
                      View Studio proof <ArrowUpRight aria-hidden="true" />
                    </button>
                    <a className="text-link" href="https://www.tiktok.com/@allyouneedtoknowf1" {...out}>
                      TikTok @allyouneedtoknowf1 <ArrowUpRight aria-hidden="true" />
                    </a>
                    <a className="text-link" href="https://www.youtube.com/channel/UCKm4MoL938Adn-sOnMv9Siw" {...out}>
                      YouTube channel <ArrowUpRight aria-hidden="true" />
                    </a>
                  </div>
                </Reveal>
                <Reveal enabled={motion}>
                  <F1Chart onProof={setProof} />
                </Reveal>
              </article>
            </div>
          </section>

          <div className="chapter-bridge into-light" aria-hidden="true" />

          <section id="experience" className="experience-section">
            <div className="container">
              <Reveal enabled={motion} className="chapter-heading">
                <p className="section-label">Experience</p>
                <h2>
                  Good work
                  <br />
                  <span>takes good people.</span>
                </h2>
                <p>
                  Building teams, making connections,
                  <br className="desktop-only" /> and turning plans into shared experiences.
                </p>
              </Reveal>
              <div className="experience-list">
                {experiences.map((e) => (
                  <article id={e.id} className="experience" key={e.id}>
                    <Reveal enabled={motion} className="experience-card">
                      <div className="experience-photo">
                        <figure>
                          <button
                            className="media-proof"
                            onClick={() => setProof([e.sourceId])}
                            aria-label={`View ${e.name} full-size photo`}
                          >
                            <Photo id={e.id} alt={source(e.sourceId).alt} />
                          </button>
                          <figcaption>
                            <span>{source(e.sourceId).label}</span>
                            <button className="text-link" onClick={() => setProof([e.sourceId])}>
                              View photo <ArrowUpRight aria-hidden="true" />
                            </button>
                          </figcaption>
                        </figure>
                      </div>
                      <div className="experience-copy">
                        <div className="experience-brand">
                          <div className={`experience-logo ${e.id}`}>
                            <img
                              src={asset(e.logo)}
                              alt={e.logoAlt}
                              width={e.logoWidth}
                              height={e.logoHeight}
                              loading="lazy"
                            />
                          </div>
                          <div>
                            <h3>{e.name}</h3>
                            <p className="role">{e.role}</p>
                            <p className="caption">{e.period}</p>
                          </div>
                        </div>
                        {e.id === 'fikomnex' && <p className="organizer">{e.brandLabel}</p>}
                        <p>
                          {e.contribution} {e.result}
                        </p>
                        <div className="experience-highlights">
                          {e.highlights.map((h) => (
                            <div className="metric" key={h.label}>
                              <strong>{h.value}</strong>
                              <span>{h.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Reveal>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section id="skills" className="skills-section">
            <div className="container">
              <Reveal enabled={motion} className="chapter-heading">
                <p className="section-label">Skills</p>
                <h2>
                  A thoughtful toolkit.
                  <br />
                  <span>Put to practical use.</span>
                </h2>
              </Reveal>
              <Reveal enabled={motion} className="capabilities">
                {content.capabilities.map((c, i) => (
                  <a key={c.name} className="capability" href={`#${c.project}`}>
                    <span className="capability-number" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3>{c.name}</h3>
                      <p>{c.example}</p>
                    </div>
                    <ArrowUpRight size={24} aria-hidden="true" />
                  </a>
                ))}
              </Reveal>
              <Reveal enabled={motion} className="tools-section">
                <h3>The tools behind the work.</h3>
                <div className="tool-grid">
                  {content.toolGroups
                    .flatMap((g) => g.apps)
                    .map((a) => (
                      <div className="tool" key={a.name}>
                        <img src={asset(a.icon)} alt="" width="48" height="48" loading="lazy" />
                        <div>
                          <h4>{a.name}</h4>
                          <p>{a.use}</p>
                        </div>
                      </div>
                    ))}
                </div>
              </Reveal>
              <Reveal enabled={motion} className="certificate">
                <div>
                  <span className="caption">Course completion</span>
                  <h3>{content.certification.name}</h3>
                  <p>
                    {content.certification.date}
                    <br />
                    Completion ID {content.certification.completionId}
                  </p>
                </div>
                <button className="button secondary" onClick={() => setProof(['certificate'])}>
                  View certificate <ArrowUpRight aria-hidden="true" />
                </button>
              </Reveal>
            </div>
          </section>

          <section id="contact" className="contact-section">
            <div className="container">
              <Reveal enabled={motion}>
                <p className="section-label">Contact</p>
                <h2>
                  Let’s make
                  <br />
                  <span>something meaningful.</span>
                </h2>
                <p>
                  For opportunities in marketing communication,
                  <br className="desktop-only" /> social media, digital marketing and public relations.
                </p>
                <div className="contact-primary-actions">
                  <a className="button primary" href={`mailto:${content.profile.email}`}>
                    Say hello <ArrowUpRight aria-hidden="true" />
                  </a>
                  <button type="button" className="button secondary copy-email-btn" onClick={copyEmail}>
                    {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
                    <span>{copied ? 'Email copied' : 'Copy email'}</span>
                  </button>
                </div>
                <a className="email-link" href={`mailto:${content.profile.email}`}>
                  {content.profile.email}
                </a>
                <span className="sr-only" role="status" aria-live="polite">
                  {copied ? 'Email address copied to clipboard.' : ''}
                </span>
                <div className="contact-links">
                  <a href={content.profile.linkedin} {...out}>
                    LinkedIn <ArrowUpRight aria-hidden="true" />
                  </a>
                  <a href={asset(content.profile.cv)} {...out}>
                    View CV <ArrowUpRight aria-hidden="true" />
                  </a>
                  <a href={asset(content.profile.portfolio)} {...out}>
                    Portfolio PDF <ArrowUpRight aria-hidden="true" />
                  </a>
                  <a href={asset(content.profile.campaignReport)} {...out}>
                    Full TIRIZ report <ArrowUpRight aria-hidden="true" />
                  </a>
                </div>
              </Reveal>
            </div>
          </section>
        </main>

        <footer className="site-footer container">
          <span>© 2026 Muhammad Raihan Ramadhan</span>
          <a href="#profile">Back to top ↑</a>
        </footer>

        <ProofDialog ids={proof} close={() => setProof(null)} />
      </MotionConfig>
    </LazyMotion>
  );
}
