import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { seoServices, serviceLinks, homeSeo, hrAnalyticsCaseStudy } from '../src/data/seoServices.mjs';

import { seoGuides, guideLinks, insightsSeo } from '../src/data/seoGuides.mjs';

const base = 'https://www.vtabsquare.com';
const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const template = readFileSync('dist/index.html', 'utf8');
const json = data => JSON.stringify(data).replaceAll('<', '\\u003c');
const organisation = {'@type':'Organization','@id':base+'/#organization',name:'VTAB Square Private Limited',url:base,logo:base+'/logo.png',email:'Information@vtabsquare.com',address:{'@type':'PostalAddress',addressLocality:'Coimbatore',addressRegion:'Tamil Nadu',addressCountry:'IN'}};
function meta(html, title, description, url) {
  const values = [
    [/<title>[^<]*<\/title>/, '<title>'+escape(title)+'</title>'],
    [/<meta name="description" content="[^"]*"\s*\/>/, '<meta name="description" content="'+escape(description)+'" />'],
    [/<link rel="canonical" href="[^"]*"\s*\/>/, '<link rel="canonical" href="'+url+'" />'],
    [/<meta property="og:title" content="[^"]*"\s*\/>/, '<meta property="og:title" content="'+escape(title)+'" />'],
    [/<meta property="og:description" content="[^"]*"\s*\/>/, '<meta property="og:description" content="'+escape(description)+'" />'],
    [/<meta property="og:url" content="[^"]*"\s*\/>/, '<meta property="og:url" content="'+url+'" />'],
    [/<meta name="twitter:title" content="[^"]*"\s*\/>/, '<meta name="twitter:title" content="'+escape(title)+'" />'],
    [/<meta name="twitter:description" content="[^"]*"\s*\/>/, '<meta name="twitter:description" content="'+escape(description)+'" />'],
  ];
  for (const [pattern, replacement] of values) {
    if (pattern.test(html)) html=html.replace(pattern, replacement);
    else if (pattern.source.includes('twitter:')) html=html.replace('</head>', replacement+'\n</head>');
    else throw new Error('Required metadata missing from build template: '+pattern.source);
  }
  return html;
}
function staticRoot(html, content) {
  if (!html.includes('<div id="root"></div>')) throw new Error('Expected empty React root in build template');
  return html.replace('<div id="root"></div>', '<div id="root">'+content+'</div>');
}
function schema(html, graph) {
  return html.replace('</head>', '<script type="application/ld+json">'+json({'@context':'https://schema.org','@graph':graph})+'</script>\n</head>');
}
function breadcrumb(url, label) {
  return {'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:base+'/'},{'@type':'ListItem',position:2,name:'Services',item:base+'/solutions'},{'@type':'ListItem',position:3,name:label,item:url}]};
}
const list = items => '<ul>'+items.map(item=>'<li>'+escape(item)+'</li>').join('')+'</ul>';
const linkList = links => '<ul>'+links.map(link=>'<li><a href="'+escape(link.href)+'">'+escape(link.label)+'</a></li>').join('')+'</ul>';
const serviceDirectory = () => '<section><h2>Explore Our Consulting &amp; Engineering Services</h2>'+serviceLinks.map(link=>'<article><h3><a href="'+escape(link.href)+'">'+escape(link.label)+'</a></h3><p>'+escape(link.description)+'</p></article>').join('')+'</section>';

const guideDirectory = () => '<section><h2><a href="/insights/">Technical insights</a></h2>'+linkList(guideLinks)+'</section>';
for (const [slug, guide] of Object.entries(seoGuides)) {
  const path = 'insights/'+slug, url = base+'/'+path+'/';
  let html = meta(template,guide.title+' | VTAB Square',guide.description,url);
  html = schema(html,[organisation,{'@type':'Article',headline:guide.title,description:guide.description,url,author:{'@id':base+'/#organization'},publisher:{'@id':base+'/#organization'}}]);
  const sections = guide.sections.map(s=>'<section><h2>'+escape(s.title)+'</h2><p>'+escape(s.body)+'</p></section>').join('');
  html = staticRoot(html,'<main><nav><a href="/">Home</a> / <a href="/insights/">Insights</a></nav><h1>'+escape(guide.title)+'</h1><p>'+escape(guide.intro)+'</p>'+sections+'<section><h2>Discuss your project</h2><a href="/contact">Schedule a consultation</a>'+linkList([{href:guide.service,label:guide.serviceLabel},{href:guide.caseStudy,label:guide.caseLabel}])+'</section></main>');
  mkdirSync(join('dist',path),{recursive:true}); writeFileSync(join('dist',path,'index.html'),html);
}
{
  const url=base+'/insights/';
  let html=schema(meta(template,insightsSeo.title,insightsSeo.description,url),[organisation,{'@type':'CollectionPage',name:insightsSeo.heading,url,description:insightsSeo.description}]);
  html=staticRoot(html,'<main><nav><a href="/">Home</a></nav><h1>'+escape(insightsSeo.heading)+'</h1><p>'+escape(insightsSeo.intro)+'</p>'+linkList(guideLinks)+'</main>');
  mkdirSync('dist/insights',{recursive:true}); writeFileSync('dist/insights/index.html',html);
}
console.log('Generated '+guideLinks.length+' technical guides and Insights index');

for (const [slug, page] of Object.entries(seoServices)) {
  const url=base+'/'+slug+'/';
  let html=meta(template,page.title+' | VTAB Square',page.description,url);
  html=schema(html,[organisation,{'@type':'Service','@id':url+'#service',name:page.title,description:page.intro,url,provider:{'@id':base+'/#organization'}},breadcrumb(url,page.title)]);
  const sections=page.sections.map(s=>'<section><h2>'+escape(s.title)+'</h2><p>'+escape(s.body)+'</p>'+list(s.points)+'</section>').join('');
  const faqs=page.faq.map(([question,answer])=>'<details><summary>'+escape(question)+'</summary><p>'+escape(answer)+'</p></details>').join('');
  html=staticRoot(html,'<main><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/solutions">Solutions</a></nav><h1>'+escape(page.title)+'</h1><p>'+escape(page.intro)+'</p><p><a href="/contact">'+escape(page.cta)+'</a></p>'+sections+'<section><h2>Typical Engagement Deliverables</h2>'+list(page.deliverables)+'</section><section><h2>Related VTAB Square Capabilities</h2>'+linkList(page.related)+'</section>'+guideDirectory()+'<section><h2>Frequently Asked Questions</h2>'+faqs+'</section><section><h2>Talk to VTAB Square</h2><p>Share your current platform, target outcome and delivery constraints. We can start with a focused assessment before defining implementation scope.</p><a href="/contact">Start a Conversation</a> · <a href="mailto:Contactsales@vtabsquare.com">Email Our Sales Team</a></section></main>');
  mkdirSync(join('dist',slug),{recursive:true});
  writeFileSync(join('dist',slug,'index.html'),html);
}
console.log('Generated '+serviceLinks.length+' crawlable service HTML entry points');

// A readable homepage is useful without JavaScript and matches the hero and service directory displayed by React.
let home = schema(meta(template,homeSeo.title,homeSeo.description,base+'/'),[organisation,{'@type':'WebSite','@id':base+'/#website',name:'VTAB Square',url:base+'/',publisher:{'@id':base+'/#organization'}}]);
home=staticRoot(home,'<main><h1>'+escape(homeSeo.heading)+'</h1><p>'+escape(homeSeo.intro)+'</p><p><a href="/solutions">See Our Services</a> · <a href="/contact">Schedule a Demo</a></p>'+serviceDirectory()+guideDirectory()+'<nav aria-label="Company"><a href="/about">About VTAB Square</a> · <a href="/contact">Contact</a></nav></main>');
writeFileSync('dist/index.html',home);

const caseStudy = {
  slug:'case-studies/sql-server-to-databricks-migration-factory',
  title:'SQL Server to Databricks AI Migration Factory Case Study | VTAB Square',
  description:'Explore VTAB Square’s SQL Server to Databricks migration factory approach for discovery, conversion, deployment, reconciliation and controlled promotion.',
  heading:'SQL Server to Databricks AI Migration Factory',
  intro:'A reusable migration-factory approach for assessing SQL Server estates, converting database objects and data pipelines, deploying to Databricks, reconciling results and controlling promotion through review gates.'
};
{
  const page=caseStudy, url=`${base}/${page.slug}/`;
  let html=meta(template,page.title,page.description,url);
  const structured=JSON.stringify({'@context':'https://schema.org','@graph':[{'@type':'Organization','@id':base+'/#organization',name:'VTAB Square Private Limited',url:base},{'@type':'Article',headline:page.heading,description:page.description,url,author:{'@id':base+'/#organization'},publisher:{'@id':base+'/#organization'}},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:base+'/'},{'@type':'ListItem',position:2,name:'Case Studies',item:base+'/case-studies/'},{'@type':'ListItem',position:3,name:page.heading,item:url}]}]}).replaceAll('<','\\u003c');
  html=html.replace('</head>',`<script type="application/ld+json">${structured}</script>\n</head>`);
  html=html.replace('<div id="root"></div>',`<div id="root"><main><h1>${escape(page.heading)}</h1><p>${escape(page.intro)}</p><h2>Migration lifecycle</h2><p>Discovery, conversion, controlled deployment, technical reconciliation, business reconciliation and reviewed remediation.</p><p><a href="/sql-server-to-databricks-migration/">Explore SQL Server to Databricks migration services</a></p></main></div>`);
  mkdirSync(join('dist',page.slug),{recursive:true}); writeFileSync(join('dist',page.slug,'index.html'),html);
}
console.log('Generated migration case study');


// Preserve the previous site's established HR analytics case-study path.
{
  const page=hrAnalyticsCaseStudy, url=base+'/'+page.slug+'/';
  let html=meta(template,page.title,page.description,url);
  html=schema(html,[organisation,{'@type':'Article','@id':url+'#article',headline:page.heading,description:page.description,url,author:{'@id':base+'/#organization'},publisher:{'@id':base+'/#organization'}},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:base+'/'},{'@type':'ListItem',position:2,name:'Power BI Consulting',item:base+'/power-bi-consulting-services/'},{'@type':'ListItem',position:3,name:page.heading,item:url}]}]);
  const sections=page.sections.map(s=>'<section><h2>'+escape(s.title)+'</h2><p>'+escape(s.body)+'</p></section>').join('');
  html=staticRoot(html,'<main><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/power-bi-consulting-services/">Power BI Consulting</a></nav><h1>'+escape(page.heading)+'</h1><p>'+escape(page.intro)+'</p><p><a href="/contact">'+escape(page.cta)+'</a></p>'+sections+'<section><h2>Discuss Your Workforce Reporting Requirements</h2><p>Share your current HR data sources, reporting challenges and desired business metrics with VTAB Square.</p><a href="/contact">'+escape(page.cta)+'</a> · <a href="mailto:Contactsales@vtabsquare.com">Email Our Sales Team</a>'+linkList(page.related)+'</section></main>');
  mkdirSync(join('dist',page.slug),{recursive:true});
  writeFileSync(join('dist',page.slug,'index.html'),html);
}
console.log('Generated legacy HR analytics case study');

// The original SPA routes previously served the homepage's title, canonical and
// empty #root to crawlers until JavaScript ran. Generate distinct HTML documents
// for every canonical URL advertised in the sitemap.
const sitePages = [
  {
    path: 'solutions',
    title: 'AI Solutions, Data Modernization & Automation | VTAB Square',
    description: 'Explore AI application development, enterprise analytics, legacy platform migration and automation services from VTAB Square.',
    heading: 'AI Solutions, Data Modernization & Automation',
    intro: 'VTAB Square helps organizations modernize reporting and data platforms, build AI applications and automate repeatable business processes.',
    sections: [
      ['Data engineering and modernization', 'Explore SQL Server to Databricks migration, data integration and analytics platform engineering.', '/sql-server-to-databricks-migration/'],
      ['Business intelligence and reporting', 'Build Power BI semantic models, dashboards, paginated reports and reporting migration plans.', '/power-bi-consulting-services/'],
      ['AI applications and automation', 'Connect AI experiences with enterprise data and workflow systems with appropriate human review.', '/ai-application-development/'],
    ],
  },
  {
    path: 'industries',
    title: 'AI and Data Solutions by Industry | VTAB Square',
    description: 'Explore how VTAB Square approaches data engineering, analytics and AI application delivery for different industry use cases.',
    heading: 'AI and Data Solutions by Industry',
    intro: 'VTAB Square applies analytics, data engineering and software automation to business workflows across multiple industries.',
    sections: [
      ['Construction and real estate', 'Explore construction planning, blueprint analysis and project estimation software.', '/solutions'],
      ['Financial services and enterprise reporting', 'Modernize reporting models and analytics with Power BI and governed data platforms.', '/power-bi-consulting-services/'],
      ['IT operations and logistics', 'Explore workflow automation, AI-assisted support and logistics applications.', '/ai-application-development/'],
    ],
  },
  {
    path: 'lab',
    title: 'AI Innovation Lab & Product Demonstrations | VTAB Square',
    description: 'Explore VTAB Square AI application concepts, prototypes, technical demonstrations and software engineering work.',
    heading: 'AI Innovation Lab and Product Demonstrations',
    intro: 'Explore VTAB Square software concepts and demonstrations spanning AI reporting, data migration, automation and application engineering.',
    sections: [
      ['AI reporting', 'Learn about the AI Reporting Platform and enterprise analytics experiences.', '/architecture/ai-reporting-platform'],
      ['Reporting migration', 'Explore QlikView to Power BI migration workflows and conversion approaches.', '/architecture/qlik-to-powerbi-migration'],
      ['Enterprise AI applications', 'Discuss an AI application use case and its integration requirements.', '/ai-application-development/'],
    ],
  },
  {
    path: 'about',
    title: 'About VTAB Square | AI & Data Engineering Company',
    description: 'Learn about VTAB Square, our engineering services and our approach to AI solutions, BI and data modernization.',
    heading: 'About VTAB Square',
    intro: 'VTAB Square Private Limited is an India-based software and consulting company working on AI applications, data modernization, business intelligence and automation.',
    sections: [
      ['Our engineering focus', 'We work across AI application development, data platforms, analytics and workflow automation.', '/solutions'],
      ['Data modernization', 'Learn about our approach to SQL Server to Databricks migration and controlled validation.', '/sql-server-to-databricks-migration/'],
      ['Start a conversation', 'Contact our team about software development and consulting requirements.', '/contact'],
    ],
  },
  {
    path: 'careers',
    title: 'Careers at VTAB Square | AI & Data Engineering',
    description: 'Explore software engineering, AI, analytics and data engineering career opportunities at VTAB Square.',
    heading: 'Careers at VTAB Square',
    intro: 'Explore opportunities to work on software engineering, artificial intelligence, analytics and data engineering at VTAB Square.',
    sections: [
      ['Engineering disciplines', 'Our work spans modern web applications, enterprise data platforms, Power BI and AI integration.', '/solutions'],
      ['Open roles and applications', 'Visit this page in your browser to view available roles and the application form.', '/careers'],
      ['Questions about careers', 'Contact VTAB Square for recruitment enquiries.', '/contact'],
    ],
  },
  {
    path: 'contact',
    title: 'Contact VTAB Square | Discuss Your AI or Data Project',
    description: 'Contact VTAB Square about AI software, Databricks migration, Power BI development, data engineering and product demonstrations.',
    heading: 'Contact VTAB Square',
    intro: 'Discuss AI application development, Databricks migration, Power BI consulting and software engineering requirements with VTAB Square.',
    sections: [
      ['Data modernization', 'Tell us about your SQL Server and Databricks migration requirements.', '/sql-server-to-databricks-migration/'],
      ['Reporting and analytics', 'Discuss Power BI, reporting migration, semantic models and dashboards.', '/power-bi-consulting-services/'],
      ['AI applications', 'Share your application or automation use case.', '/ai-application-development/'],
    ],
  },
  {
    path: 'architecture/ai-reporting-platform',
    title: 'AI Reporting Platform | VTAB Square AI Products',
    description: 'Explore VTAB Square AI Reporting Platform for enterprise analytics, natural language queries, dashboards and automated insights.',
    heading: 'AI Reporting Platform',
    intro: 'Explore an AI-assisted reporting approach connecting enterprise data with dashboards, natural language queries and analytics workflows.',
    sections: [
      ['Reporting capabilities', 'Explore data connectivity, dashboards, automated analytics and executive reporting workflows.', '/power-bi-consulting-services/'],
      ['Related services', 'Discuss reporting architecture, Power BI development and data engineering.', '/solutions'],
      ['Request a demonstration', 'Contact VTAB Square to discuss the reporting platform and your requirements.', '/contact'],
    ],
  },
  {
    path: 'architecture/qlik-to-powerbi-migration',
    title: 'QlikView to Power BI Migration | VTAB Square AI Products',
    description: 'Explore VTAB Square QlikView to Power BI migration approach for expressions, data models, DAX measures and reporting validation.',
    heading: 'QlikView to Power BI Migration',
    intro: 'Explore a structured approach to converting QlikView reporting logic and data models into Power BI while validating measures and business outputs.',
    sections: [
      ['Migration discovery', 'Inventory QlikView reports, expressions, data sources and business dependencies.', '/power-bi-consulting-services/'],
      ['Conversion and validation', 'Review data models, DAX measures, visuals and business reconciliation.', '/power-bi-consulting-services/'],
      ['Discuss your migration', 'Contact VTAB Square about QlikView to Power BI modernization.', '/contact'],
    ],
  },
];
for (const page of sitePages) {
  const url = base + '/' + page.path;
  let html = meta(template, page.title, page.description, url);
  const data = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.description,
    url,
    isPartOf: { '@type': 'WebSite', name: 'VTAB Square', url: base + '/' },
  }).replaceAll('<', '\\u003c');
  html = html.replace('</head>', '<script type="application/ld+json">' + data + '</script>\n</head>');
  const sections = page.sections.map(([heading, body, href]) =>
    '<section><h2>' + escape(heading) + '</h2><p>' + escape(body) +
    '</p><a href="' + href + '">Learn more</a></section>'
  ).join('');
  const root = '<div id="root"><main><h1>' + escape(page.heading) +
    '</h1><p>' + escape(page.intro) + '</p>' + sections + (page.path === 'solutions' ? serviceDirectory()+guideDirectory() : '') +
    '<p>Contact <a href="mailto:Information@vtabsquare.com">Information@vtabsquare.com</a> about your project.</p></main></div>';
  html = html.replace('<div id="root"></div>', root);
  mkdirSync(join('dist', page.path), { recursive: true });
  writeFileSync(join('dist', page.path, 'index.html'), html);
}
console.log('Generated ' + sitePages.length + ' crawlable original route HTML entry points');
