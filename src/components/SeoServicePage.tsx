import React from 'react';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { trackBusinessEvent } from '../lib/analyticsService';

import { guideLinks, seoGuides } from '../data/seoGuides.mjs';
import { seoServices } from '../data/seoServices.mjs';

export type SeoServiceSlug = keyof typeof seoServices;

export const SeoServicePage: React.FC<{ slug: SeoServiceSlug; onScheduleDemo:(interest?:string)=>void }> = ({slug,onScheduleDemo}) => {
  const service=seoServices[slug];
  const enquirySubject = encodeURIComponent('VTAB Square enquiry: ' + service.title);
  const enquiryBody = encodeURIComponent('Hello VTAB Square team,\n\nI would like to discuss ' + service.title + '.\n\nMy requirement: \n\nCompany: \n\nThank you.');
  const enquiryHref = `mailto:Contactsales@vtabsquare.com?subject=${enquirySubject}&body=${enquiryBody}`;
  return <div className="pt-28 pb-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-14">
    <header className="max-w-4xl space-y-5">
      <nav aria-label="Breadcrumb" className="text-xs text-slate-400 flex flex-wrap gap-2">
        <a href="/" className="hover:text-cyan-300">Home</a><span>/</span>
        <a href="/solutions" className="hover:text-cyan-300">Solutions</a><span>/</span>
        <span className="text-slate-300">{service.title}</span>
      </nav>
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-cyan-400">{service.eyebrow}</p>
      <h1 className="text-4xl md:text-6xl font-extrabold text-white leading-tight">{service.title}</h1>
      <p className="text-lg text-slate-300 leading-relaxed">{service.intro}</p>
      <div className="flex flex-wrap gap-3">
        <button onClick={()=>onScheduleDemo(service.title)} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold">
          {service.cta}<ArrowRight className="w-4 h-4"/>
        </button>
        <a href="#deliverables" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-white/15 hover:border-cyan-400/40 text-slate-200 font-semibold">
          See Engagement Deliverables
        </a>
      </div>
    </header>
    <section className="grid md:grid-cols-3 gap-6">
      {service.sections.map(section=><article key={section.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-4">
        <h2 className="text-xl font-bold text-white">{section.title}</h2>
        <p className="text-sm text-slate-300 leading-relaxed">{section.body}</p>
        <ul className="space-y-2">{section.points.map(point=><li key={point} className="flex gap-2 text-sm text-slate-300"><CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"/><span>{point}</span></li>)}</ul>
      </article>)}
    </section>
    <section id="deliverables" className="grid md:grid-cols-2 gap-6 scroll-mt-28">
      <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
        <h2 className="text-2xl font-bold text-white">Typical Engagement Deliverables</h2>
        <ul className="mt-5 space-y-3">{service.deliverables.map(item=><li key={item} className="flex gap-2 text-sm text-slate-300"><CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5"/><span>{item}</span></li>)}</ul>
      </article>
      <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
        <h2 className="text-2xl font-bold text-white">Related VTAB Square Capabilities</h2>
        <p className="mt-3 text-sm text-slate-300">Explore connected services and product engineering work relevant to this engagement.</p>
        <div className="mt-5 flex flex-col gap-3">{service.related.map(link=><a key={link.href} href={link.href} className="text-cyan-300 font-semibold inline-flex items-center gap-2">{link.label}<ArrowRight className="w-4 h-4"/></a>)}</div>
      </article>
    </section>
    <section className="space-y-4">
      <h2 className="text-2xl font-bold text-white">Frequently Asked Questions</h2>
      {service.faq.map(([question, answer]) => <details key={question} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
        <summary className="cursor-pointer text-white font-semibold">{question}</summary>
        <p className="mt-3 text-slate-300 leading-relaxed">{answer}</p>
      </details>)}
    </section>
    <section className="rounded-3xl border border-cyan-500/20 bg-cyan-500/[0.05] p-7 md:p-10">
      <h2 className="text-2xl font-bold text-white">Talk to VTAB Square</h2>
      <p className="mt-3 text-slate-300">Share your platform, approximate workload size and target outcome. We will discuss assessment scope, acceptance criteria and next steps before any implementation commitment. Do not send production credentials or customer data.</p>
      <div className="mt-5 flex flex-wrap items-center gap-5">
        <button onClick={()=>onScheduleDemo(service.title)} className="rounded-xl bg-blue-600 hover:bg-blue-500 px-5 py-3 text-white font-semibold inline-flex items-center gap-2">{service.cta} <ArrowRight className="w-4 h-4"/></button>
        <a href={enquiryHref} onClick={()=>trackBusinessEvent('service_email_click')} className="text-cyan-300 font-semibold inline-flex items-center gap-2"><Mail className="w-4 h-4"/> Email Our Sales Team</a>
      </div>
    </section>
    <section className="space-y-3"><h2 className="text-2xl font-bold text-white">Technical insights</h2><ul className="space-y-2">{guideLinks.filter(link => { const g = seoGuides[link.slug as keyof typeof seoGuides]; return g.service === '/'+slug+'/' || g.caseStudy === '/'+slug+'/'; }).map(link => <li key={link.href}><a className="text-cyan-400 hover:underline" href={link.href}>{link.label}</a></li>)}</ul><a href="/insights/" className="text-cyan-400 hover:underline">Browse all technical guides</a></section>
  </div>;
};
