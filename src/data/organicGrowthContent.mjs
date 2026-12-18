// Shared editorial copy for the rendered website and static HTML; examples are not customer claims.
export const migrationFactoryStudy = {
  title:'SQL Server to Databricks AI Migration Factory Case Study | VTAB Square',
  description:'Technical walkthrough of VTAB Square’s SQL Server to Databricks migration factory: discovery, conversion, medallion architecture, validation and release gates.',
  heading:'SQL Server to Databricks AI Migration Factory',
  intro:'Explore the architecture and assessment approach of VTAB Square’s own migration accelerator. This technical walkthrough describes the workflow and an illustrative acceptance scenario; it is not a client testimonial or a promise of savings.',
  sections:[
    {title:'Challenge: migrate logic, not just tables',body:'A SQL Server reporting estate can include stored procedures, views, SSIS packages, scheduled jobs and dependencies that encode business rules. A migration must identify the workloads suitable for an analytical lakehouse, preserve the required business logic and distinguish transactional workloads that should remain in an operational system.'},
    {title:'Architecture: inventory to governed lakehouse',body:'The factory design starts with source metadata and dependency discovery. Conversion artifacts target suitable Databricks SQL or pipeline implementations. A representative lakehouse uses Bronze for source-aligned data, Silver for validated and standardized records, and Gold for business-ready datasets with agreed ownership and access policies.'},
    {title:'Conversion and exception handling',body:'Classify source objects as convertible, requiring redesign, or needing manual review. Flag procedural SQL, collations, datatype differences, temporary tables and SSIS script components rather than assuming every object translates. Review generated artifacts before execution; retain the mapping and exception inventory.'},
    {title:'Controlled deployment and reconciliation',body:'Use separate development and test environments, deployment logs and promotion approvals. Reconcile row counts, distinct keys, relevant aggregates, null handling, incremental behavior and business KPI results against the same source snapshot. Record mismatches and review any proposed AI-assisted remediation before re-running validation.'},
    {title:'Illustrative acceptance scenario',body:'Suppose a source invoice extract contains 1,000 valid rows and a total amount of 250,000 currency units. A target with 1,000 rows but a total of 249,900 fails the agreed exact monetary reconciliation; the difference must be investigated even though row counts match. Resolve the discrepancy, repeat the tests and obtain the business owner’s approval. These numbers are illustrative, not results from a client deployment.'},
    {title:'Decision gates and handover',body:'Proceed to production only after conversion exceptions, agreed reconciliation tolerances, security, performance and operational readiness have been accepted. Deliver the approved object inventory, migration backlog, validation evidence, runbook and rollback plan. A focused assessment establishes scope and estimates before the larger migration is committed.'}
  ],
  links:[
    {href:'/sql-server-to-databricks-migration/',label:'SQL Server to Databricks migration services'},
    {href:'/insights/sql-server-to-databricks-migration-checklist/',label:'Assessment and cutover checklist'},
    {href:'/insights/databricks-migration-reconciliation-case-study/',label:'Reconciliation worked example'},
    {href:'/resources/migration-assessment-checklist.csv',label:'Download the assessment checklist (CSV)'}
  ]
};

export const serviceGrowth = {
  'sql-server-to-databricks-migration':{
    section:{title:'What a migration assessment covers',body:'For data platform owners evaluating SQL Server to Databricks, start with a redacted object inventory and an agreed representative workload. Separate ingestion from SQL and SSIS conversion, and estimate engineering and test effort using complexity and dependency evidence rather than table counts. The assessment can compare staging, incremental load, security, acceptance and cutover options.',points:['Identify T-SQL, stored procedure and SSIS conversion exceptions','Define source-to-target reconciliation and business acceptance criteria','Prioritize pilot workloads, dependencies and deployment gates']},
    faq:[['What determines migration effort and cost?','Estimates depend on object complexity, dependencies, data volumes, orchestration, required re-engineering, validation, security and cutover constraints. We recommend an initial scope assessment and representative pilot before quoting a full migration.'],['What should we prepare for the first assessment?','A redacted inventory, approximate table and procedure counts, SSIS or scheduled jobs, current reporting workloads, proposed target and required delivery date. Do not send credentials or production data in an enquiry.']],
    links:[{href:'/insights/databricks-migration-reconciliation-case-study/',label:'Migration reconciliation worked example'},{href:'/resources/migration-assessment-checklist.csv',label:'Migration assessment checklist (CSV)'}]
  },
  'power-bi-consulting-services':{
    section:{title:'Power BI consulting engagement options',body:'Start with the decision the report must support, the data grain and the existing semantic model. For a new model, define reusable measures and relationships; for an existing estate, prioritize inaccurate totals, slow visuals, refresh reliability and ownership. Agree an assessment or delivery scope and measurable acceptance criteria before implementation.',points:['Semantic model, DAX and Power Query audit','Dashboard and paginated-report design and performance review','Workspace permissions, release validation and support handover']},
    faq:[['Can we start with a single dashboard or model?','Yes. A focused review can identify issues in one representative report and its semantic model; a broader engagement can be scoped from that evidence.']],
    links:[{href:'/insights/power-bi-semantic-model-qa-case-study/',label:'Power BI semantic model QA worked example'},{href:'/insights/legacy-bi-migration-validation-case-study/',label:'Legacy BI migration validation walkthrough'}]
  },
  'qlik-to-power-bi-migration':{
    section:{title:'Preserve Qlik selection behavior in Power BI',body:'Inventory Set Analysis, variables, alternate states, associations and calculated expressions. Agree expected results for selected and excluded values, date ranges and exceptions before redesigning the target model. Use report families with different complexity in the pilot so estimates reflect conversion effort.',points:['Document selections and expression semantics','Rebuild and test measures in representative filter contexts','Reconcile results and obtain report-owner sign-off']},
    faq:[['How do you validate Set Analysis conversion?','Capture the original metric definition and expected output for selected filter states, then compare the target DAX result using the equivalent dataset and filter context. Non-equivalent behavior is reviewed before release.']],
    links:[{href:'/insights/legacy-bi-migration-validation-case-study/',label:'Qlik and Tableau migration validation walkthrough'},{href:'/resources/migration-assessment-checklist.csv',label:'Migration assessment checklist (CSV)'}]
  },
  'tableau-to-power-bi-migration':{
    section:{title:'Translate Tableau calculations with evidence',body:'Inventory workbooks, live or extract sources, calculated fields, level-of-detail expressions, table calculations and user interactions. Document calculation grain and filter order before agreeing target model and DAX logic. Reconcile equivalent snapshots and test drill paths, parameters and export needs.',points:['Map calculations and workbook dependencies','Validate table calculations, filters and totals at the intended grain','Review visual parity, accessibility and release readiness']},
    faq:[['Will all Tableau visuals behave identically?','Not necessarily. Review the business decision and expected interactions, identify design changes and confirm those changes with report owners rather than promising pixel-for-pixel equivalence.']],
    links:[{href:'/insights/legacy-bi-migration-validation-case-study/',label:'Tableau and Qlik migration validation walkthrough'},{href:'/resources/migration-assessment-checklist.csv',label:'Migration assessment checklist (CSV)'}]
  },
  'power-bi-testing-services':{
    section:{title:'Power BI regression testing scope',body:'A useful QA engagement starts with independently calculated expected values, representative snapshots and role scenarios. Build a regression checklist for measures, interactions, security, refresh and deployment. Track failures to the source/model/visual layer and document release decisions.',points:['Data reconciliation and DAX regression tests','Role scenarios, filter behavior and accessibility checks','Evidence, exception triage and repeatable release gates']},
    faq:[['Can testing be introduced without replacing our reports?','Yes. Start with a high-priority existing report, define expected results and build a repeatable validation suite. Automation scope depends on supported interfaces and access.']],
    links:[{href:'/insights/power-bi-semantic-model-qa-case-study/',label:'Semantic model QA worked example'}]
  }
};

export const newGuides={
  'databricks-migration-reconciliation-case-study':{
    title:'SQL Server to Databricks Reconciliation: Technical Case Walkthrough',description:'A worked migration reconciliation scenario covering keys, aggregates, nulls, incremental loads, exceptions and approval gates.',
    intro:'This illustrative worked case explains how a migration engineer can use VTAB Square’s migration-factory approach to validate a pilot. The dataset and numbers are hypothetical; no customer outcome is claimed.',
    service:'/sql-server-to-databricks-migration/',serviceLabel:'Databricks migration assessment',caseStudy:'/case-studies/sql-server-to-databricks-migration-factory/',caseLabel:'Migration Factory technical case study',
    resource:'/resources/migration-assessment-checklist.csv',
    sections:[
      {title:'Choose an equivalent source and target snapshot',body:'Use a controlled invoice-domain extract with documented keys, currency, timezone, status and cutoff. Compare the same source snapshot to the target after conversion; do not compare a continuously changing source with an earlier target.'},
      {title:'Worked reconciliation example',body:'Assume 1,000 source rows, 1,000 distinct invoice keys and total invoice value of 250,000. If 1,000 target rows contain 999 distinct keys, one key may be duplicated or absent. If the sum is 249,900, the target is also short by 100. Matching row counts alone do not satisfy the acceptance test.'},
      {title:'Trace exceptions to transformations',body:'Compare grouped totals by business unit and date, inspect duplicate and unmatched keys, and review decimal rounding, null defaults, filters, join cardinality and timezone conversions. Record the affected rule and proposed change; treat generated remediation as a candidate requiring review.'},
      {title:'Validate incremental and replay behavior',body:'Run the same controlled change set twice and ensure the intended update semantics do not duplicate data. Validate late records, updates, deletes where relevant, restart after a partial failure and the agreed watermark behavior.'},
      {title:'Delivery evidence and release decision',body:'Capture source and target query evidence, exceptions, corrected results and reviewer decision. Define sign-off criteria, security review, performance targets and rollback before widening the pilot. Download the assessment template and adapt test tolerances to your business.'}
    ]
  },
  'legacy-bi-migration-validation-case-study':{
    title:'Qlik or Tableau to Power BI: Migration Validation Case Walkthrough',description:'An illustrative reporting migration case: measure mappings, calculation context, target model, reconciliation and rollout.',
    intro:'This technical example illustrates the assessment workflow for VTAB Square’s reporting migration accelerators using a hypothetical sales dashboard, not a named customer or measured business outcome.',
    service:'/power-bi-consulting-services/',serviceLabel:'Power BI migration consulting',caseStudy:'/qlik-to-power-bi-migration/',caseLabel:'Qlik migration services',
    resource:'/resources/migration-assessment-checklist.csv',
    sections:[
      {title:'Scope a representative legacy report family',body:'Choose a sales overview and supporting detail report. Record source platform sheets, filters, calculated expressions, date context, parameters, data source snapshot, users and export requirements. Identify the report owner and the business definitions that must be preserved.'},
      {title:'Map semantics before visual reconstruction',body:'For a Qlik expression, capture selection behavior, excluded values and set modifiers. For Tableau, capture calculation level and filter context. Preserve the business definition rather than blindly translating syntax. Document how equivalent Power BI relationships and DAX measures should behave.'},
      {title:'Illustrative KPI parity test',body:'Suppose a source sales total is 60,000 for January and 40,000 for February. With both months selected the expected total is 100,000. A report showing 60,000 under both-month selection has failed the context test. Investigate date relationships, filters and calculation definitions; repeat comparisons for empty and multiple-selection scenarios.'},
      {title:'Test the model, report and users',body:'Validate dataset grain, keys, model relationships and filter direction. Check totals, drill-through, selection resets, accessibility and export. Test security using approved role scenarios and ensure the reports consume the intended development or test data source.'},
      {title:'Pilot and plan migration waves',body:'Agree which reports to retire, consolidate or rebuild, and document approved differences in visual behavior. Estimate conversion and test effort from the pilot, then prepare deployment, support and rollback responsibilities. Start with a discovery assessment rather than assuming a fixed conversion percentage.'}
    ]
  },
  'power-bi-semantic-model-qa-case-study':{
    title:'Power BI Semantic Model and QA: Worked Technical Case',description:'An example of Power BI data reconciliation, DAX context validation, model review, security and release evidence.',
    intro:'This illustrative technical case describes a method for investigating inconsistent totals in a representative Power BI semantic model. It does not describe a customer engagement or assert measured performance gains.',
    service:'/power-bi-testing-services/',serviceLabel:'Power BI testing and QA services',caseStudy:'/power-bi-consulting-services/',caseLabel:'Power BI consulting services',
    sections:[
      {title:'Establish expected results independently',body:'Define the measure and grain with a report owner, and produce expected outputs from the approved source snapshot. A percentage measure may need a ratio of totals rather than an average of row percentages; confirm the business definition before correcting the model.'},
      {title:'Worked ratio-of-totals calculation',body:'Suppose region A has 8 successful orders of 10 and region B has 20 of 40. Their individual rates are 80% and 50%, but the overall rate is 28 divided by 50, or 56%, not the simple average of 65%. A test should include both the regional and total contexts.'},
      {title:'Diagnose model and measure behavior',body:'Check duplicate dimension keys, unmatched facts, relationship direction, date behavior, filter context, DAX denominator handling and blank values. Confirm whether a mismatch originates in source transformation, semantic model logic or a specific visual configuration.'},
      {title:'Create a regression suite',body:'Use expected result fixtures for key measures, totals and filter combinations. Include authorized role tests, refresh validation, drill-through, bookmarks, export and representative performance checks. Record reproducible evidence, the defect owner and resolved or accepted exceptions.'},
      {title:'Agree readiness for release',body:'A successful test run is evidence for a release decision, not a guarantee that every defect is removed. Obtain report-owner approval for agreed scenarios, validate target environment connections and maintain the regression suite for subsequent changes.'}
    ]
  }
};
