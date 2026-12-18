import React from 'react';
import { seoGuides, guideLinks, insightsSeo } from '../data/seoGuides.mjs';

export type GuideSlug = keyof typeof seoGuides;
const linkClass = 'text-cyan-400 hover:underline focus-visible:outline focus-visible:outline-cyan-400';
export function SeoGuidePage({slug, onScheduleDemo}: {slug: GuideSlug | null; onScheduleDemo: (interest?: string) => void}) {
  const guide = slug ? seoGuides[slug] : null;
  return <div className="max-w-5xl mx-auto px-5 pt-28 pb-20 space-y-8">
    <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 text-sm text-slate-400"><a href="/" className={linkClass}>Home</a><span>/</span>{guide ? <a href="/insights/" className={linkClass}>Insights</a> : <span>Insights</span>}</nav>
    <h1 className="text-3xl sm:text-5xl font-bold text-white leading-tight">{guide ? guide.title : insightsSeo.heading}</h1>
    <p className="text-lg text-slate-300 leading-relaxed">{guide ? guide.intro : insightsSeo.intro}</p>
    {guide ? <>
      <article className="space-y-7">{guide.sections.map(section => <section key={section.title} className="space-y-3"><h2 className="text-2xl font-semibold text-white">{section.title}</h2><p className="leading-relaxed text-slate-300">{section.body}</p></section>)}</article>
      <section className="border border-white/15 rounded-2xl p-6 space-y-4"><h2 className="text-2xl font-semibold text-white">Discuss your project</h2><p className="text-slate-300">Share your current platform, objectives and delivery constraints. Start with a focused assessment and agree the scope before implementation.</p><button onClick={() => onScheduleDemo(guide.serviceLabel)} className="rounded-xl bg-blue-600 text-white px-5 py-3 font-semibold">Schedule a consultation</button><div className="flex flex-wrap gap-4"><a href={guide.service} className={linkClass}>{guide.serviceLabel}</a><a href={guide.caseStudy} className={linkClass}>{guide.caseLabel}</a>{'resource' in guide && typeof guide.resource === 'string' && <a href={guide.resource} className={linkClass} download>Download migration assessment checklist (CSV)</a>}</div></section>
    </> : <section className="grid gap-5 sm:grid-cols-2">{guideLinks.map(link => <article key={link.href} className="border border-white/15 rounded-2xl p-6 space-y-3"><h2 className="text-xl font-semibold"><a href={link.href} className={linkClass}>{link.label}</a></h2><p className="text-slate-300">{link.description}</p><a href={link.href} className={linkClass}>Read the guide</a></article>)}</section>}
    {guide && <a href="/insights/" className={linkClass}>All technical insights</a>}
  </div>;
}
