import React from 'react';
import { ArrowRight } from 'lucide-react';
import { migrationFactoryStudy as study } from '../data/organicGrowthContent.mjs';

export const MigrationFactoryCaseStudy: React.FC<{onScheduleDemo:(interest?:string)=>void}> = ({onScheduleDemo}) => (
  <div className="pt-28 pb-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-12">
    <header className="max-w-4xl space-y-5">
      <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 text-sm text-slate-400"><a href="/" className="text-cyan-400">Home</a><span>/</span><a href="/sql-server-to-databricks-migration/" className="text-cyan-400">Databricks migration</a></nav>
      <h1 className="text-4xl md:text-6xl font-extrabold text-white">{study.heading}</h1>
      <p className="text-lg text-slate-300 leading-relaxed">{study.intro}</p>
      <button onClick={()=>onScheduleDemo(study.heading)} className="inline-flex gap-2 items-center rounded-xl px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold">Request a Migration Assessment <ArrowRight className="w-4 h-4"/></button>
    </header>
    <article className="grid md:grid-cols-2 gap-6">{study.sections.map(section=><section key={section.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-7 space-y-3"><h2 className="text-xl font-bold text-white">{section.title}</h2><p className="text-slate-300 leading-relaxed">{section.body}</p></section>)}</article>
    <section className="rounded-3xl border border-cyan-500/20 bg-cyan-500/[0.05] p-7 md:p-10 space-y-4">
      <h2 className="text-2xl font-bold text-white">Evaluate your migration scope</h2>
      <p className="text-slate-300">Share an approximate inventory, target platform and desired outcome. We will discuss assessment scope, dependencies, acceptance criteria and next steps before defining an implementation.</p>
      <button onClick={()=>onScheduleDemo(study.heading)} className="text-cyan-300 font-semibold inline-flex gap-2 items-center">Discuss your project <ArrowRight className="w-4 h-4"/></button>
      <ul className="space-y-2">{study.links.map(link=><li key={link.href}><a className="text-cyan-400 hover:underline" href={link.href}>{link.label}</a></li>)}</ul>
    </section>
  </div>
);
