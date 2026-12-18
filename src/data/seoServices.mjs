import { serviceGrowth } from './organicGrowthContent.mjs';
// Shared public service content for the React UI and crawlable build output.
const originalServices = {
  'sql-server-to-databricks-migration': {
    title: 'SQL Server to Databricks Migration Services',
    eyebrow: 'Data Platform Modernization',
    intro: 'Plan a SQL Server to Databricks migration with a structured assessment of databases, T-SQL scripts, stored procedures, SQL Server Integration Services (SSIS) dependencies and reporting workloads. Evaluate conversion options, reconcile source and target results, and define a controlled cutover.',
    cta: 'Request a Databricks Migration Assessment',
    deliverables: ['Source inventory, SQL script and SSIS dependency map','Migration-wave and target architecture plan','Conversion and deployment artifacts','Technical and business reconciliation evidence','DEV-to-TEST promotion and cutover runbook'],
    related: [{href:'/architecture/ai-reporting-platform',label:'AI Reporting Platform'},{href:'/power-bi-consulting-services/',label:'Power BI Consulting'}],
    sections: [
      { title:'SQL Server Migration Discovery & Assessment', body:'We assess SQL Server schemas, tables, views, stored procedures, T-SQL scripts, scheduled jobs and ETL dependencies before defining migration waves. For SSIS, we establish package inventories, connections, transformations and orchestration dependencies to determine the appropriate target approach.', points:['Inventory T-SQL scripts, database objects and SSIS dependencies','Classify compatibility, business-critical workloads and migration complexity','Agree target architecture, delivery scope and validation requirements'] },
      { title:'Convert SQL Scripts to Databricks & Assess SSIS Workloads', body:'Map T-SQL functions, joins, temporary tables, procedural dependencies and data types to appropriate Databricks SQL or pipeline patterns. For SSIS packages, assess which transformations and orchestration steps can be redesigned on Databricks and which require manual engineering or another integration approach.', points:['T-SQL to Databricks SQL compatibility assessment and conversion','SSIS control-flow, data-flow and integration mapping','Delta Lake, medallion design and Unity Catalog governance'] },
      { title:'Reconciliation & Controlled Cutover', body:'Technical and business reconciliation help teams compare source and target results before promotion and cutover.', points:['Row-count and data-quality checks','Business KPI reconciliation','Phased promotion and rollback planning'] },
    ],
  },
  'power-bi-consulting-services': {
    title: 'Power BI Consulting & Migration Services',
    eyebrow: 'Business Intelligence & Analytics',
    intro: 'Design, modernize and govern Power BI solutions with semantic models, DAX, Power Query, report engineering, migration support and performance-focused delivery.',
    cta: 'Discuss Your Power BI Requirement',
    deliverables: ['Current-state BI assessment','Semantic model and reporting architecture','DAX and Power Query remediation plan','Migration validation checklist','Workspace, security and deployment guidance'],
    related: [{href:'/architecture/qlik-to-powerbi-migration',label:'QlikView to Power BI Migration'},{href:'/sql-server-to-databricks-migration/',label:'Databricks Migration'}],
    sections: [
      { title:'Power BI Architecture & Development', body:'Build maintainable analytics solutions around business KPIs, governed models and reusable reporting patterns.', points:['Semantic model design','DAX and Power Query engineering','Dashboard and paginated report delivery'] },
      { title:'BI Platform Migration', body:'Plan migrations from legacy reporting platforms while preserving business logic, measures and user workflows.', points:['QlikView to Power BI assessment','Report and KPI mapping','Validation and adoption planning'] },
      { title:'Optimization & Governance', body:'Improve model quality, report performance and maintainability with structured technical review.', points:['Model and DAX review','Unused-object and performance analysis','Security and workspace governance guidance'] },
    ],
  },
  'ai-application-development': {
    title: 'Enterprise AI Application Development',
    eyebrow: 'AI Engineering',
    intro: 'Build practical AI applications that combine enterprise data, workflow automation, modern web experiences and human oversight for production use cases.',
    cta: 'Discuss an AI Application',
    deliverables: ['Use-case and data readiness assessment','Solution architecture and integration plan','Prototype with measurable acceptance criteria','Security, audit and human-review controls','Production deployment and operational handover'],
    related: [{href:'/architecture/ai-reporting-platform',label:'AI Reporting Platform'},{href:'/solutions',label:'Enterprise Solutions'}],
    sections: [
      { title:'AI Solution Discovery', body:'Translate business problems into bounded AI use cases with clear data, integration and human-review requirements.', points:['Use-case and workflow mapping','Data and integration assessment','Prototype-to-production roadmap'] },
      { title:'Application Engineering', body:'Develop AI-enabled web applications, assistants and automation workflows integrated with enterprise systems.', points:['LLM and RAG integration','API and workflow automation','Modern React and service architecture'] },
      { title:'Production Readiness', body:'Design for controlled access, observability and review rather than treating AI as an isolated demonstration.', points:['Authentication and role design','Auditability and human approval','Deployment and operational support'] },
    ],
  },
};

export const seoServices = {
  "sql-server-to-databricks-migration": { ...originalServices["sql-server-to-databricks-migration"], ...{
  "description": "SQL Server to Databricks migration services: T-SQL script conversion, SSIS workload assessment, reconciliation, governance and phased cutover planning.",
  "faq": [
    [
      "Can existing SQL Server stored procedures be migrated to Databricks?",
      "We assess dependencies and T-SQL compatibility first. Conversion may require rewriting procedural logic as Databricks SQL or data pipelines, followed by reconciliation."
    ],
    [
      "How do you validate migration accuracy?",
      "We define source-to-target checks for row counts, data quality and agreed business KPIs before approving promotion or cutover."
    ],
    [
      "How do you convert SQL Server scripts to Databricks SQL?",
      "Inventory the SQL scripts and dependencies, review differences in syntax, functions, data types and procedural behavior, then convert compatible logic and test query outputs against the source. Complex scripts may require redesign rather than direct translation."
    ],
    [
      "Can Microsoft SSIS packages be migrated to Databricks?",
      "SSIS packages do not simply run as native Databricks workloads. Package discovery should identify sources, destinations, transformations, scheduling, scripts, error handling and external dependencies. Our migration assessment maps those requirements to an appropriate target design and identifies components needing manual remediation."
    ],
    [
      "Can international teams request a Databricks migration assessment?",
      "Teams in the United States, Ireland and other markets can discuss a remote discovery engagement with VTAB Square. We agree workshop timing, access requirements, scope, validation criteria and delivery arrangements before implementation."
    ]
  ],
  "related": [
    {
      "href": "/case-studies/sql-server-to-databricks-migration-factory/",
      "label": "Migration Factory technical case study"
    },
    {
      "href": "/power-bi-consulting-services/",
      "label": "Power BI Consulting"
    },
    {
      "href": "/architecture/ai-reporting-platform",
      "label": "AI Reporting Platform"
    }
  ]
} },
  "power-bi-consulting-services": { ...originalServices["power-bi-consulting-services"], ...{
  "description": "Power BI consulting for semantic models, DAX, Power Query, dashboards, paginated reports, performance tuning, migration and report governance.",
  "faq": [
    [
      "Can you fix slow or inaccurate Power BI reports?",
      "We trace performance and calculation problems through visuals, DAX, relationships, transformation logic and source data, then propose testable remediation."
    ],
    [
      "Can you support Power BI migrations?",
      "Yes. We assess source platform dependencies, convert compatible business logic, and validate measures and reports against agreed acceptance criteria."
    ]
  ],
  "related": [
    {
      "href": "/qlik-to-power-bi-migration/",
      "label": "Qlik to Power BI Migration"
    },
    {
      "href": "/tableau-to-power-bi-migration/",
      "label": "Tableau to Power BI Migration"
    },
    {
      "href": "/power-bi-testing-services/",
      "label": "Power BI Testing & RCA"
    },
    {
      "href": "/case-studies/hr-analytics-dashboard-case-study-driving-workforce-insights-for-better-decision-making/",
      "label": "HR Analytics Dashboard Case Study"
    },
    {
      "href": "/sql-server-to-databricks-migration/",
      "label": "Databricks Migration"
    }
  ]
} },
  "ai-application-development": { ...originalServices["ai-application-development"], ...{
  "description": "Enterprise AI development for LLM and RAG applications, workflow automation, secure integrations, human review and production-ready web applications.",
  "faq": [
    [
      "How do we decide which AI use cases to implement?",
      "We start with workflow discovery, available data, integration constraints and measurable acceptance criteria to select a bounded use case."
    ],
    [
      "Can AI applications connect to existing enterprise systems?",
      "Integration depends on the source system’s supported APIs, access policies and data readiness. Permissions and human review are considered during design."
    ]
  ],
  "related": [
    {
      "href": "/custom-software-development/",
      "label": "Custom Software Development"
    },
    {
      "href": "/architecture/ai-reporting-platform",
      "label": "AI Reporting Platform"
    },
    {
      "href": "/power-bi-consulting-services/",
      "label": "Power BI Consulting"
    }
  ]
} },
  ...{
  "qlik-to-power-bi-migration": {
    "title": "QlikView & Qlik Sense to Power BI Migration Services",
    "description": "Migrate QlikView and Qlik Sense reports to Power BI with application inventory, Set Analysis and expression conversion, semantic models and KPI validation.",
    "eyebrow": "Business Intelligence Migration",
    "intro": "Move QlikView and Qlik Sense analytics to Power BI with a structured assessment of source applications, expressions, data models, dashboards and downstream business dependencies. Define the conversion scope and validate the resulting reports before rollout.",
    "cta": "Request a Qlik Migration Assessment",
    "sections": [
      {
        "title": "Qlik application inventory and assessment",
        "body": "Prioritize apps based on business use, data sources, expression complexity and dependency risks.",
        "points": [
          "Inventory Qlik apps, sheets and expressions",
          "Document business-critical KPIs and selections",
          "Define migration waves and acceptance criteria"
        ]
      },
      {
        "title": "Power BI model and expression conversion",
        "body": "Translate compatible Qlik logic into an appropriate Power BI semantic model while documenting exceptions that need reviewed remediation.",
        "points": [
          "Map Set Analysis and expressions to DAX",
          "Rebuild associations as tested model relationships",
          "Review Power Query and source connectivity"
        ]
      },
      {
        "title": "Report reconstruction and validation",
        "body": "Compare target results with original business outputs, including selections and relevant filter contexts.",
        "points": [
          "Rebuild priority visuals and report navigation",
          "Reconcile business measures and filter scenarios",
          "Prepare handover and rollout guidance"
        ]
      }
    ],
    "deliverables": [
      "Qlik inventory and migration scope",
      "Expression and data-model mapping",
      "Report conversion backlog and exception list",
      "KPI validation evidence",
      "Rollout and governance recommendations"
    ],
    "faq": [
      [
        "Can you automatically convert every Qlik expression?",
        "No converter can safely promise complete one-to-one conversion. Complex Set Analysis, alternate states and model differences may need manual redesign and testing."
      ],
      [
        "Can you assess migration effort before conversion?",
        "Yes. A discovery engagement inventories source apps, expressions and data dependencies to identify complexity, priorities and an implementation approach."
      ]
    ],
    "related": [
      {
        "href": "/architecture/qlik-to-powerbi-migration",
        "label": "Explore our Qlik migration accelerator"
      },
      {
        "href": "/power-bi-consulting-services/",
        "label": "Power BI Consulting"
      },
      {
        "href": "/power-bi-testing-services/",
        "label": "Power BI Testing & RCA"
      }
    ]
  },
  "tableau-to-power-bi-migration": {
    "title": "Tableau to Power BI Migration Services",
    "description": "Tableau to Power BI migration assessment, workbook inventory, calculated-field conversion, semantic model redesign, report reconstruction and KPI testing.",
    "eyebrow": "Business Intelligence Migration",
    "intro": "Plan and deliver a controlled migration from Tableau to Power BI, preserving business definitions and validating selected reports against their source workbooks. Review calculation differences, data access and reporting requirements before conversion.",
    "cta": "Request a Tableau Migration Assessment",
    "sections": [
      {
        "title": "Workbook and data-source discovery",
        "body": "Inspect Tableau dashboards, worksheets, calculated fields, filters and data connections to understand migration complexity.",
        "points": [
          "Workbook and data-source inventory",
          "Calculation and interaction dependency mapping",
          "Prioritized migration-wave plan"
        ]
      },
      {
        "title": "Power BI report and semantic model redesign",
        "body": "Translate compatible calculations and reporting logic into DAX, Power Query and a maintainable Power BI semantic model.",
        "points": [
          "Map calculated fields and level-of-detail logic",
          "Review model granularity and relationships",
          "Rebuild visuals and report interactions"
        ]
      },
      {
        "title": "Business validation and adoption",
        "body": "Compare prioritized metrics and filter scenarios before recommending deployment.",
        "points": [
          "KPI and total reconciliation",
          "Visual and filter regression scenarios",
          "Security, workspace and handover planning"
        ]
      }
    ],
    "deliverables": [
      "Workbook assessment and complexity matrix",
      "Calculation conversion mapping",
      "Power BI report and model plan",
      "Validation checklist and exception log",
      "Deployment and adoption recommendations"
    ],
    "faq": [
      [
        "Will Tableau dashboards look identical in Power BI?",
        "The platforms have different visualization and interaction capabilities. We agree essential business behavior and visual requirements first, then document exceptions."
      ],
      [
        "How are Tableau level-of-detail calculations handled?",
        "We assess calculation granularity, filter behavior and model context before choosing an appropriate DAX or model design and validating results."
      ]
    ],
    "related": [
      {
        "href": "/architecture/tableau2pbi-enterprise-bi-migration-workbench",
        "label": "Explore our Tableau migration workbench"
      },
      {
        "href": "/power-bi-consulting-services/",
        "label": "Power BI Consulting"
      },
      {
        "href": "/power-bi-testing-services/",
        "label": "Power BI Testing & RCA"
      }
    ]
  },
  "power-bi-testing-services": {
    "title": "Power BI Testing, QA & Root Cause Analysis Services",
    "description": "Power BI QA consulting for report regression, DAX and KPI reconciliation, semantic model validation, filter behavior, defect evidence and root cause analysis.",
    "eyebrow": "Analytics Quality Assurance",
    "intro": "Validate Power BI dashboards and semantic models before a release or migration. When a reported number differs from the expected result, trace the issue through the report, DAX, relationships, transformations and source data.",
    "cta": "Discuss a Power BI QA Assessment",
    "sections": [
      {
        "title": "Report and KPI regression testing",
        "body": "Define test scenarios from business requirements, report filters and expected source results.",
        "points": [
          "Validate totals, subtotals and KPI calculations",
          "Test slicers, drill-through and filter context",
          "Compare outputs across environments"
        ]
      },
      {
        "title": "Semantic-model quality and root cause analysis",
        "body": "Trace data discrepancies through the reporting stack and isolate the layer that needs investigation.",
        "points": [
          "DAX and relationship review",
          "Power Query and source reconciliation",
          "Evidence-led root cause and impact assessment"
        ]
      },
      {
        "title": "Release readiness and remediation",
        "body": "Prioritize defects, produce reproducible evidence and verify remediation against agreed test cases.",
        "points": [
          "Defect reproduction and evidence",
          "Regression and acceptance checklist",
          "Retest and handover recommendations"
        ]
      }
    ],
    "deliverables": [
      "Report and KPI test matrix",
      "Defect list with reproduction evidence",
      "Source-to-report reconciliation results",
      "Root cause and remediation recommendations",
      "Release-readiness checklist"
    ],
    "faq": [
      [
        "Can you investigate a Power BI total that differs from SQL?",
        "Yes. We review the source query, filter context, model relationships and DAX calculation to identify evidence of the discrepancy."
      ],
      [
        "Can QA support a migration from Qlik or Tableau?",
        "Yes. We can define business reconciliation and regression scenarios comparing agreed source and target outputs."
      ]
    ],
    "related": [
      {
        "href": "/architecture/qa-ai-autonomous-testing-platform",
        "label": "Explore our QA testing platform"
      },
      {
        "href": "/power-bi-consulting-services/",
        "label": "Power BI Consulting"
      },
      {
        "href": "/tableau-to-power-bi-migration/",
        "label": "Tableau Migration"
      },
      {
        "href": "/qlik-to-power-bi-migration/",
        "label": "Qlik Migration"
      }
    ]
  },
  "custom-software-development": {
    "title": "Custom Software & Web Application Development",
    "description": "Custom web application and business software development: responsive websites, workflow portals, API integrations, business dashboards and maintainable delivery.",
    "eyebrow": "Software Engineering",
    "intro": "Build custom business websites, web applications and workflow portals around your organization's specific processes. VTAB Square combines frontend and backend engineering, business data integration and testing with an implementation scope agreed against your requirements.",
    "cta": "Discuss Your Software Development Project",
    "sections": [
      {
        "title": "Discovery and architecture",
        "body": "Clarify the business workflow, users, integrations and desired outcomes before selecting the technical approach.",
        "points": [
          "Requirements and user journey discovery",
          "Application architecture and data design",
          "Scope and acceptance criteria"
        ]
      },
      {
        "title": "Web and business application engineering",
        "body": "Implement responsive experiences and application services with appropriate access controls and integration boundaries.",
        "points": [
          "Responsive websites and web portals",
          "API and business-system integration",
          "Workflow, data and reporting interfaces"
        ]
      },
      {
        "title": "Testing and production readiness",
        "body": "Review critical journeys, error handling and deployment requirements before handing over an application.",
        "points": [
          "Functional and regression testing",
          "Deployment and operational documentation",
          "Maintenance and enhancement planning"
        ]
      }
    ],
    "deliverables": [
      "Requirements and implementation plan",
      "Application architecture and interface design",
      "Tested application increments",
      "Deployment and handover documentation",
      "Support and enhancement recommendations"
    ],
    "faq": [
      [
        "Can you build a website and integrate it with business applications?",
        "Yes. We assess the workflows and supported APIs before designing a website or portal that connects to the required systems."
      ],
      [
        "Can we start with a prototype before a full project?",
        "Yes. A scoped prototype or discovery phase can help establish feasibility, requirements and acceptance criteria before a larger implementation."
      ]
    ],
    "related": [
      {
        "href": "/ai-application-development/",
        "label": "AI Application Development"
      },
      {
        "href": "/power-bi-consulting-services/",
        "label": "Power BI Consulting"
      },
      {
        "href": "/solutions",
        "label": "Explore all services"
      }
    ]
  }
}
};

const internationalDelivery = {
  'sql-server-to-databricks-migration': 'Discuss SQL Server, T-SQL and SSIS migration assessments with teams in Ireland, the UK and the US, including access to customer-managed Databricks environments, reconciliation and agreed time-zone overlap.',
  'power-bi-consulting-services': 'We can discuss remote Power BI consulting for teams in Ireland, the UK and the US, covering report requirements, semantic models, customer-controlled workspaces and agreed review hours.',
  'qlik-to-power-bi-migration': 'For distributed Qlik modernization teams, agree inventory access, report-owner reviews, expression validation and migration acceptance criteria before starting remote delivery.',
  'tableau-to-power-bi-migration': 'For distributed Tableau modernization teams, define workbook access, calculation mapping, business reconciliation and release milestones before starting remote delivery.',
  'power-bi-testing-services': 'International QA engagements can be scoped around customer-controlled test workspaces, baseline reports, test evidence and agreed overlap with report owners.',
  'ai-application-development': 'For international AI application projects, discuss hosting and data access constraints, human review, integration requirements and evaluation criteria with the customer team.',
  'custom-software-development': 'Distributed software delivery can be planned around agreed collaboration hours, repository access, release approvals, support ownership and customer hosting requirements.',
};
for (const [slug, service] of Object.entries(seoServices)) {
  service.sections.push({title:'International project delivery', body:internationalDelivery[slug], points:['Remote scope discovery and assessment','Customer-approved access and delivery constraints','Agree milestones and acceptance criteria before implementation']});
}
for (const [slug, extra] of Object.entries(serviceGrowth)) {
  const service = seoServices[slug];
  service.sections.push(extra.section);
  service.faq.push(...extra.faq);
  service.related.push(...extra.links);
}
export const serviceLinks = Object.entries(seoServices).map(([slug, service]) => ({ slug, href: '/' + slug + '/', label: service.title, description: service.description }));
export const homeSeo = {
  title: 'Databricks Migration, Power BI & AI Services | VTAB Square',
  description: 'VTAB Square provides SQL Server to Databricks migration, Power BI consulting, Qlik and Tableau migrations, AI applications and custom software for international businesses.',
  heading: 'Your IT Partner for Data, Reports & Software',
  intro: 'We migrate your data to modern cloud platforms such as Databricks, build Power BI reports your leadership can act on, and develop AI applications that take routine work off your team.'
};

// Restores the established historical case-study slug with original, current-service content.
export const hrAnalyticsCaseStudy = {
  "slug": "case-studies/hr-analytics-dashboard-case-study-driving-workforce-insights-for-better-decision-making",
  "title": "Power BI HR Analytics Dashboard Case Study | VTAB Square",
  "heading": "HR Analytics Dashboard Case Study: Workforce Reporting with Power BI",
  "description": "See how a Power BI HR analytics dashboard brings headcount, attendance, payroll and workforce measures together with HR-system integration and controlled reporting.",
  "intro": "An enterprise workforce-reporting requirement brought together data from HR systems to give decision-makers a consolidated view of workforce metrics. The dashboard approach replaces fragmented manual reporting with a governed Power BI experience.",
  "sections": [
    {
      "title": "The workforce reporting challenge",
      "body": "HR and leadership teams needed a consistent way to understand workforce size, attendance and engagement across business departments. Fragmented source records and manual report preparation made it difficult to compare results."
    },
    {
      "title": "The dashboard solution",
      "body": "VTAB Square developed a Power BI workforce reporting approach that brings HR-system data and spreadsheet inputs into a reporting model. The dashboard presents headcount, attendance, workforce distribution and engagement measures with department-level analysis."
    },
    {
      "title": "Data model and validation",
      "body": "A workforce analytics engagement should define metric calculation rules, reconcile data against the source HR systems and establish refresh, report access and approval requirements. Sensitive workforce data requires access controls and appropriate aggregation."
    },
    {
      "title": "How to apply this approach to your organisation",
      "body": "Start by identifying reporting objectives, source HR systems and the measures to be reported. Agree definitions and reporting granularity, then scope a dashboard implementation, validation process and operational handover."
    }
  ],
  "cta": "Discuss Your HR Analytics Dashboard",
  "related": [
    {
      "href": "/power-bi-consulting-services/",
      "label": "Power BI Consulting & Migration Services"
    },
    {
      "href": "/power-bi-testing-services/",
      "label": "Power BI Testing & Root Cause Analysis"
    },
    {
      "href": "/architecture/ai-reporting-platform",
      "label": "Explore the AI Reporting Platform"
    }
  ]
};
