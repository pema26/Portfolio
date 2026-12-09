// ============================================================================
//  src/pages/Home.jsx: the HOME page  (the "/" route)
// ============================================================================
//
//  WHAT'S HERE: an introduction, featured work, the section portals,
//  selected research, and a contact call-to-action.
//  Edit the marked spots to make it yours.
// ============================================================================

import { Link } from 'react-router';
import ProjectCard from '../components/cards/ProjectCard';
import SectionPortals from '../components/navigation/SectionPortals';
import { usePageMeta } from '../hooks/usePageMeta';
import { projects } from '../content/projects';
import { research } from '../content/research';
import { CATEGORY_META, STATUS_META } from '../lib/projectMeta';
import { newestFirst } from '../lib/dates';

const leadProjectId = 'payment-review';
const paymentReviewPreview = {
  src: `${import.meta.env.BASE_URL}projects_images/payment-review-recurring.png`,
  alt: 'Payment Review dashboard showing recurring transactions and the review controls',
  width: 1600,
  height: 1091,
  priority: true,
};

const featured = projects.filter((project) => project.featured).sort((a, b) => (
  Number(b.id === leadProjectId) - Number(a.id === leadProjectId) || newestFirst(a, b)
));

// Same for research: a small strip keeps the "code + science" balance on show.
const featuredResearch = research.filter((entry) => entry.featured).sort(newestFirst);

const sectionLinkClass = 'inline-flex min-h-11 items-center rounded-lg px-2.5 py-1.5 text-body font-semibold text-link transition-colors hover:text-accent-600 lg:text-prominent dark:hover:text-accent-100';

function Home() {
  // Keep this title in sync with index.html's initial title and sharing metadata.
  usePageMeta(
    'Pema Tsering website',
    'Software developer based near London, building Python and SQL applications, financial data tools, and interactive web projects.',
  );

  return (
    <>
      {/* ===================== HERO ===================== */}
      {/* EDIT HERE: your name and one-line positioning statement. */}
      <section className="home-intro flex flex-col items-center justify-center pt-2 pb-10 text-center sm:pb-14">
        <h1 className="page-heading text-display tracking-tight">
          Pema Tsering
        </h1>
        <p className="mt-4 text-summary font-semibold uppercase tracking-wider text-link lg:text-body">
          Aspiring Software Engineer - Based near London, UK
        </p>
        <p className="mt-4 max-w-[52ch] font-serif text-lede text-slate-900 lg:max-w-[62ch] lg:text-intro-lede dark:text-white">
          I build applications for analysing data and solving practical problems.
        </p>
        <div className="mt-5 grid w-full max-w-[66ch] gap-3 text-left text-slate-700 lg:w-11/12 lg:max-w-[92rem] lg:grid-cols-2 lg:gap-x-[clamp(1.5rem,3vw,3.5rem)] lg:text-prominent dark:text-slate-300">
          <p>
            My latest project is a Flask and PostgreSQL dashboard that identifies
            recurring payments across seven years of bank transactions. It combines
            SQL-based analysis, a web interface, and a review workflow that saves
            decisions to the database.
          </p>
          <p>
            My background in biochemistry introduced me to programming through
            biological modelling and data analysis. I’m now looking for a junior
            software development role, with projects spanning financial data,
            bioinformatics, and interactive web tools.
          </p>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/projects"
            className="inline-flex min-h-11 items-center rounded-lg bg-accent-700 px-5 py-2 text-summary font-semibold text-white transition hover:bg-accent-800 lg:min-h-14 lg:px-8 lg:text-body"
          >
            View my work
          </Link>
          <Link
            to="/contact"
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-500 px-5 py-2 text-summary font-semibold text-slate-900 transition hover:border-accent-600 hover:text-link lg:min-h-14 lg:px-8 lg:text-body dark:border-slate-400 dark:text-white"
          >
            Get in touch
          </Link>
        </div>
      </section>

      {/* ===================== FEATURED PROJECTS ===================== */}
      <section aria-labelledby="featured-work-title">
        <h2 id="featured-work-title" className="section-heading mb-5 text-center">
          Featured work
        </h2>

        {featured.length === 0 ? (
          <p className="text-slate-600 dark:text-slate-400">
            No featured projects yet. Set <code>featured: true</code> in a
            project's <code>meta</code> to show it here.
          </p>
        ) : (
          <div className="grid gap-panel-gap sm:grid-cols-2">
            {featured.map((project) => (
              <div key={project.id} className={project.id === leadProjectId ? 'sm:col-span-2' : undefined}>
                <ProjectCard
                  id={project.id}
                  title={project.title}
                  description={project.description}
                  tags={project.tags}
                  badge={CATEGORY_META[project.category]}
                  status={STATUS_META[project.status]}
                  completed={project.status === 'complete'}
                  progress={project.category === 'guided' ? project.progress : undefined}
                  preview={project.id === leadProjectId ? paymentReviewPreview : undefined}
                />
              </div>
            ))}
          </div>
        )}
        <div className="mt-1 flex justify-end">
          <Link to="/projects" className={sectionLinkClass}>
            All projects
          </Link>
        </div>
      </section>

      <SectionPortals />

      {/* ===================== SELECTED RESEARCH ===================== */}
      {featuredResearch.length > 0 && (
        <section className="pt-4 pb-5" aria-labelledby="selected-research-title">
          <div className="mb-4 grid items-center gap-x-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <h2 id="selected-research-title" className="section-heading text-center sm:col-start-2">
              Selected research
            </h2>
            <Link to="/research" className={`${sectionLinkClass} justify-self-end`}>
              All research
            </Link>
          </div>
          <div className="grid gap-panel-gap sm:grid-cols-2">
            {featuredResearch.map((entry) => (
              <ProjectCard
                key={entry.id}
                id={entry.id}
                title={entry.title}
                basePath="/research"
                badge={{ label: entry.researchType || 'Research', tone: 'teal' }}
              />
            ))}
          </div>
        </section>
      )}

      {/* ===================== CONTACT CTA ===================== */}
      <section className="home-contact my-6 rounded-panel border px-panel py-9 text-center sm:py-12" aria-labelledby="home-contact-title">
        <h2 id="home-contact-title" className="section-heading">
          Let's talk
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-slate-700 dark:text-slate-200">
          Interested in my work or have an opportunity to share? I'd love to hear
          from you.
        </p>
        <Link
          to="/contact"
          className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-accent-700 px-5 py-2 text-summary font-semibold text-white transition hover:bg-accent-800"
        >
          Contact me
        </Link>
      </section>
    </>
  );
}

export default Home;
