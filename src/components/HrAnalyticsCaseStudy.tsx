import React from 'react';
import { ArrowRight } from 'lucide-react';
import { hrAnalyticsCaseStudy as study } from '../data/seoServices.mjs';

export const HrAnalyticsCaseStudy: React.FC<{onScheduleDemo:(interest?:string)=>void}> = ({onScheduleDemo}) => (
  <div className="pt-28 pb-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-12">
    <header className="max-w-4xl space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-400 flex flex-wrap gap-2">
        <a href="/" className="hover:text-cyan-300">Home</a><span>/</span>
        <a href="/power-bi-consulting-services/" className="hover:text-cyan-300">Power BI Consulting</a><span>/</span>
        <span>HR Analytics Case Study</span>
      </nav>
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-cyan-400">Workforce Analytics Case Study</p>
      <h1 className="text-4xl md:text-6xl font-extrabold text-white">{study.heading}</h1>
      <p className="text-lg text-slate-300 leading-relaxed">{study.intro}</p>
      <button onClick={()=>onScheduleDemo('Power BI HR Analytics Dashboard')} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold">{study.cta}<ArrowRight className="w-4 h-4" aria-hidden="true" /></button>
    </header>
    <div className="grid md:grid-cols-2 gap-6">
      {study.sections.map(section=><section key={section.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-7">
        <h2 className="text-xl font-bold text-white">{section.title}</h2>
        <p className="mt-3 leading-relaxed text-slate-300">{section.body}</p>
      </section>)}
    </div>
    <section className="rounded-3xl border border-cyan-500/20 bg-cyan-500/[0.05] p-7 md:p-10">
      <h2 className="text-2xl font-bold text-white">Discuss Your Workforce Reporting Requirements</h2>
      <p className="mt-3 text-slate-300">Share your current HR data sources, reporting challenges and desired business metrics with VTAB Square.</p>
      <div className="mt-5 flex flex-wrap items-center gap-5">
        <button onClick={()=>onScheduleDemo('Power BI HR Analytics Dashboard')} className="text-cyan-300 font-semibold inline-flex items-center gap-2">{study.cta}<ArrowRight className="w-4 h-4" aria-hidden="true" /></button>
        <a href="mailto:Contactsales@vtabsquare.com?subject=HR%20analytics%20dashboard%20enquiry" className="text-cyan-300 font-semibold">Email Our Sales Team</a>
      </div>
      <ul className="mt-6 space-y-3">{study.related.map(link=><li key={link.href}><a href={link.href} className="text-blue-300 font-semibold inline-flex items-center gap-2">{link.label}<ArrowRight className="w-4 h-4" aria-hidden="true" /></a></li>)}</ul>
    </section>
  </div>
);
