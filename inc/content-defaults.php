<?php
/**
 * Bundled content defaults.
 *
 * These arrays are the seed data for the `service` and `industry` custom post
 * types. On activation they are imported into the database so that every value
 * becomes editable from wp-admin; they remain here as a fallback so the theme
 * never renders an empty navigation, and as documentation of the meta keys each
 * post type expects.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Default service definitions, in navigation order.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_default_services() {
	return array(
		'digital-transformation' => array(
			'title'      => __( 'Digital Transformation & Modernization', 'invergis' ),
			'menu_title' => __( 'Digital Transformation', 'invergis' ),
			'icon'       => 'transform',
			'tagline'    => __( 'Modernize the core so the business can move at market speed.', 'invergis' ),
			'excerpt'    => __( 'We replace the constraints of legacy platforms and manual process with modern architecture, automation and operating models that compound in value.', 'invergis' ),
			'overview'   => __( 'Most transformation programs stall because they are run as technology projects. We start from the operating model — the decisions, hand-offs and measures that govern how work actually happens — and modernize the platform underneath it in slices that ship. Each slice retires cost, removes risk or opens a new revenue path, so the business case is proven long before the last legacy system is switched off.', 'invergis' ),
			'capabilities' => array(
				'Digital Strategy',
				'Legacy Modernization',
				'Application Modernization',
				'Process Automation',
				'Technology Modernization',
				'Digital Operating Models',
				'Enterprise Transformation',
			),
			'tech'      => array( 'Microservices', 'Event-Driven Architecture', 'API Platforms', 'Kubernetes', 'Low-Code Automation', 'RPA', 'Domain-Driven Design', 'CI/CD' ),
			'benefits'  => array(
				array( 'title' => __( 'Lower cost to serve', 'invergis' ), 'text' => __( 'Retire duplicated platforms and manual handling so run cost falls as capability rises.', 'invergis' ) ),
				array( 'title' => __( 'Faster release cadence', 'invergis' ), 'text' => __( 'Decoupled services and automated pipelines take releases from quarterly to weekly.', 'invergis' ) ),
				array( 'title' => __( 'Reduced platform risk', 'invergis' ), 'text' => __( 'Unsupported technology and single points of failure are removed on a planned schedule.', 'invergis' ) ),
				array( 'title' => __( 'Change the business can absorb', 'invergis' ), 'text' => __( 'Operating model, roles and measures move with the technology, so adoption holds.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'Modernization run as a technology project, disconnected from how the business actually works', 'invergis' ), 'text' => __( 'A target operating model that the platform is rebuilt to serve', 'invergis' ) ),
				array( 'title' => __( 'A big-bang programme whose value lands years after the spend', 'invergis' ), 'text' => __( 'Slices that ship, each retiring cost or risk on its own', 'invergis' ) ),
				array( 'title' => __( 'Legacy systems documented only by the people who remember them', 'invergis' ), 'text' => __( 'Domain models and interfaces that outlive any individual', 'invergis' ) ),
				array( 'title' => __( 'Adoption treated as training bolted on at the end', 'invergis' ), 'text' => __( 'Roles, measures and hand-offs moved with the technology', 'invergis' ) ),
			),
		),
		'cloud' => array(
			'title'      => __( 'Cloud Transformation & Infrastructure', 'invergis' ),
			'menu_title' => __( 'Cloud & Infrastructure', 'invergis' ),
			'icon'       => 'cloud',
			'tagline'    => __( 'Cloud that earns its cost — resilient, automated and governed.', 'invergis' ),
			'excerpt'    => __( 'Strategy, migration and modernization across AWS, Azure and Google Cloud, with the landing zones, automation and FinOps discipline that keep the platform economical.', 'invergis' ),
			'overview'   => __( 'A migration that lifts servers into someone else\'s data center changes the invoice, not the operating model. We land workloads on a governed foundation — identity, network, guardrails and cost accountability defined before the first move — then modernize the workloads that justify it. What you get is a platform teams can self-serve safely, with spend that tracks demand instead of drifting.', 'invergis' ),
			'capabilities' => array(
				'Cloud Strategy',
				'Cloud Migration',
				'Cloud Modernization',
				'AWS',
				'Microsoft Azure',
				'Google Cloud',
				'DevOps',
				'Infrastructure Automation',
				'Cloud Management',
				'Infrastructure Monitoring',
				'Cloud Optimization',
			),
			'tech'      => array( 'AWS', 'Microsoft Azure', 'Google Cloud', 'Kubernetes', 'Terraform', 'Ansible', 'GitOps', 'Observability', 'FinOps' ),
			'benefits'  => array(
				array( 'title' => __( 'Predictable cloud spend', 'invergis' ), 'text' => __( 'Tagging, showback and rightsizing turn cloud cost into a managed line item.', 'invergis' ) ),
				array( 'title' => __( 'Elastic capacity', 'invergis' ), 'text' => __( 'Demand peaks are absorbed automatically instead of provisioned for all year.', 'invergis' ) ),
				array( 'title' => __( 'Engineered resilience', 'invergis' ), 'text' => __( 'Multi-zone design and tested recovery paths hold the service level you commit to.', 'invergis' ) ),
				array( 'title' => __( 'Compliance by default', 'invergis' ), 'text' => __( 'Policy-as-code guardrails keep environments inside your control framework.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'Servers lifted into someone else\'s data center, unchanged', 'invergis' ), 'text' => __( 'Workloads modernized where the economics justify it', 'invergis' ) ),
				array( 'title' => __( 'Cloud spend that drifts with nobody accountable for it', 'invergis' ), 'text' => __( 'Tagging, showback and rightsizing with a named owner', 'invergis' ) ),
				array( 'title' => __( 'Environments hand-built and impossible to reproduce', 'invergis' ), 'text' => __( 'Landing zones and infrastructure defined as code', 'invergis' ) ),
				array( 'title' => __( 'Guardrails written as policy documents', 'invergis' ), 'text' => __( 'Guardrails the platform enforces on every deploy', 'invergis' ) ),
			),
		),
		'data-analytics' => array(
			'title'      => __( 'Data & Analytics', 'invergis' ),
			'menu_title' => __( 'Data & Analytics', 'invergis' ),
			'icon'       => 'data',
			'tagline'    => __( 'Turn scattered data into decisions the business trusts.', 'invergis' ),
			'excerpt'    => __( 'Modern data platforms, governed pipelines and analytics products that put a reliable number in front of the people who act on it.', 'invergis' ),
			'overview'   => __( 'Analytics fails on trust long before it fails on technology. We build the platform and the governance together: modelled domains, documented lineage, ownership that has a name attached, and delivery focused on the decisions that actually change outcomes. Dashboards are the visible part; the durable asset is a data foundation that later AI work can stand on.', 'invergis' ),
			'capabilities' => array(
				'Data Strategy',
				'Data Engineering',
				'Data Warehousing',
				'Business Intelligence',
				'Data Visualization',
				'Predictive Analytics',
				'Data Governance',
				'Reporting',
				'Big Data',
				'Machine Learning Analytics',
			),
			'tech'      => array( 'Snowflake', 'Databricks', 'BigQuery', 'Azure Synapse', 'dbt', 'Apache Spark', 'Airflow', 'Power BI', 'Tableau', 'Kafka' ),
			'benefits'  => array(
				array( 'title' => __( 'One agreed set of numbers', 'invergis' ), 'text' => __( 'Governed definitions end the reconciliation meetings between competing reports.', 'invergis' ) ),
				array( 'title' => __( 'Decisions in hours', 'invergis' ), 'text' => __( 'Self-service models put answers in the hands of the business, not a reporting queue.', 'invergis' ) ),
				array( 'title' => __( 'AI-ready foundations', 'invergis' ), 'text' => __( 'Clean, lineage-tracked data is the prerequisite every AI initiative eventually meets.', 'invergis' ) ),
				array( 'title' => __( 'Defensible governance', 'invergis' ), 'text' => __( 'Access, retention and quality controls stand up to audit and regulator scrutiny.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'Dashboards nobody trusts enough to act on', 'invergis' ), 'text' => __( 'Governed pipelines with lineage back to the source', 'invergis' ) ),
				array( 'title' => __( 'Every new question answered with another extract', 'invergis' ), 'text' => __( 'Modelled domains that answer questions without new plumbing', 'invergis' ) ),
				array( 'title' => __( 'Data quality discovered by the people downstream', 'invergis' ), 'text' => __( 'Contracts and tests that fail the pipeline, not the report', 'invergis' ) ),
				array( 'title' => __( 'Analytics that describes what already happened', 'invergis' ), 'text' => __( 'Data products that change what happens next', 'invergis' ) ),
			),
		),
		'artificial-intelligence' => array(
			'title'      => __( 'Artificial Intelligence & Generative AI', 'invergis' ),
			'menu_title' => __( 'Artificial Intelligence', 'invergis' ),
			'icon'       => 'ai',
			'tagline'    => __( 'Intelligence designed to accelerate business transformation.', 'invergis' ),
			'excerpt'    => __( 'From strategy and experimentation to enterprise-scale implementation, we help organizations turn AI into measurable business outcomes.', 'invergis' ),
			'overview'   => __( 'The gap between an impressive demo and a system the enterprise depends on is evaluation, integration and governance. We size the opportunity against real process economics, build on your own data with retrieval and guardrails, and instrument quality so accuracy is measured rather than asserted. Models change constantly; the architecture we leave behind lets you swap them without rebuilding the business logic around them.', 'invergis' ),
			'capabilities' => array(
				'AI Strategy & Consulting',
				'Generative AI',
				'Large Language Models',
				'Machine Learning',
				'Natural Language Processing',
				'AI Automation',
				'AI-Powered Applications',
				'Intelligent Assistants',
				'Predictive Analytics',
				'AI Integration',
			),
			'tech'      => array( 'LLM Orchestration', 'RAG Architectures', 'Vector Databases', 'MLOps', 'Model Evaluation', 'Fine-Tuning', 'Prompt Engineering', 'Responsible AI' ),
			'benefits'  => array(
				array( 'title' => __( 'Cycle time removed', 'invergis' ), 'text' => __( 'Document-heavy and repetitive work is compressed from days into minutes.', 'invergis' ) ),
				array( 'title' => __( 'Measured accuracy', 'invergis' ), 'text' => __( 'Evaluation harnesses and human review gates make quality an observable metric.', 'invergis' ) ),
				array( 'title' => __( 'Governed adoption', 'invergis' ), 'text' => __( 'Data boundaries, audit trails and policy controls satisfy risk and legal from day one.', 'invergis' ) ),
				array( 'title' => __( 'No model lock-in', 'invergis' ), 'text' => __( 'An abstraction layer lets you move to a better or cheaper model as the market shifts.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'Pilots that impress in a demo and stall before production', 'invergis' ), 'text' => __( 'Evaluation, guardrails and a path to run it for real', 'invergis' ) ),
				array( 'title' => __( 'Models with no line back to a business measure', 'invergis' ), 'text' => __( 'Use cases chosen and sized against a stated outcome', 'invergis' ) ),
				array( 'title' => __( 'Ungoverned prompts and data leaving the perimeter', 'invergis' ), 'text' => __( 'Policy, retention and access enforced at the platform', 'invergis' ) ),
				array( 'title' => __( 'AI bolted onto a process nobody redesigned', 'invergis' ), 'text' => __( 'The work redesigned around what the model is good at', 'invergis' ) ),
			),
			'featured'  => true,
		),
		'digital-experience' => array(
			'title'      => __( 'Digital Experience', 'invergis' ),
			'menu_title' => __( 'Digital Experience', 'invergis' ),
			'icon'       => 'experience',
			'tagline'    => __( 'Experiences customers choose and employees actually use.', 'invergis' ),
			'excerpt'    => __( 'Research-led design and engineering across web, mobile, commerce and the internal tools your people depend on every day.', 'invergis' ),
			'overview'   => __( 'Experience work earns its budget when it moves a number — conversion, retention, completion, time-on-task. We ground design in research and analytics, build a design system engineers can move quickly inside, and instrument the journey so improvement continues after launch. The same discipline applies whether the user is a customer at checkout or a colleague closing a case.', 'invergis' ),
			'capabilities' => array(
				'UX/UI Design',
				'Web Applications',
				'Mobile Applications',
				'Customer Experience',
				'Employee Experience',
				'Digital Commerce',
				'Personalization',
				'Experience Platforms',
				'Omnichannel Experiences',
			),
			'tech'      => array( 'React', 'Next.js', 'React Native', 'Design Systems', 'Headless CMS', 'Commerce Platforms', 'CDP', 'Analytics & Experimentation' ),
			'benefits'  => array(
				array( 'title' => __( 'Higher conversion', 'invergis' ), 'text' => __( 'Friction is found in research and removed before it costs another quarter of revenue.', 'invergis' ) ),
				array( 'title' => __( 'Consistency at scale', 'invergis' ), 'text' => __( 'A shared design system keeps every team on brand without slowing them down.', 'invergis' ) ),
				array( 'title' => __( 'Accessible by default', 'invergis' ), 'text' => __( 'WCAG conformance is built into components rather than retrofitted under deadline.', 'invergis' ) ),
				array( 'title' => __( 'Evidence over opinion', 'invergis' ), 'text' => __( 'Experimentation settles design debates with data from your own users.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'Redesigns driven by internal opinion', 'invergis' ), 'text' => __( 'Research that establishes what users actually do', 'invergis' ) ),
				array( 'title' => __( 'A brand that fragments across web, mobile and internal tools', 'invergis' ), 'text' => __( 'One design system the whole estate draws from', 'invergis' ) ),
				array( 'title' => __( 'Accessibility handled as a pre-launch audit', 'invergis' ), 'text' => __( 'Accessibility built into the components themselves', 'invergis' ) ),
				array( 'title' => __( 'Experience measured by launch dates', 'invergis' ), 'text' => __( 'Experience measured by task completion and drop-off', 'invergis' ) ),
			),
		),
		'product-engineering' => array(
			'title'      => __( 'Product Engineering', 'invergis' ),
			'menu_title' => __( 'Product Engineering', 'invergis' ),
			'icon'       => 'product',
			'tagline'    => __( 'Engineering teams that ship, and keep shipping.', 'invergis' ),
			'excerpt'    => __( 'Product strategy, software engineering and quality practice for the platforms your business runs on and sells.', 'invergis' ),
			'overview'   => __( 'We work as a product team, not a ticket queue: a clear thesis about the user and the outcome, short cycles with working software at the end of each, and quality engineered in rather than inspected at the end. Teams are built to be handed over — documented, tested and covered by pipelines your own engineers can run on day one.', 'invergis' ),
			'capabilities' => array(
				'Product Strategy',
				'Product Development',
				'Software Engineering',
				'Application Development',
				'Application Modernization',
				'Quality Engineering',
				'DevOps',
				'Product Maintenance',
				'Product Scalability',
			),
			'tech'      => array( 'Java', '.NET', 'Node.js', 'Python', 'Go', 'React', 'Kubernetes', 'Test Automation', 'CI/CD', 'Performance Engineering' ),
			'benefits'  => array(
				array( 'title' => __( 'Predictable delivery', 'invergis' ), 'text' => __( 'Short cycles and visible metrics replace status decks with working software.', 'invergis' ) ),
				array( 'title' => __( 'Quality that holds', 'invergis' ), 'text' => __( 'Automated coverage keeps regression cost flat as the codebase grows.', 'invergis' ) ),
				array( 'title' => __( 'Scale without rewrites', 'invergis' ), 'text' => __( 'Architecture sized for the next order of magnitude, not just today\'s load.', 'invergis' ) ),
				array( 'title' => __( 'Clean handover', 'invergis' ), 'text' => __( 'Documentation, tests and runbooks transfer ownership without a knowledge cliff.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'Delivery speed traded against quality every sprint', 'invergis' ), 'text' => __( 'Automated testing and pipelines that make both routine', 'invergis' ) ),
				array( 'title' => __( 'Architecture decided implicitly, one ticket at a time', 'invergis' ), 'text' => __( 'Decisions recorded with the trade-off they accepted', 'invergis' ) ),
				array( 'title' => __( 'Products that work until they meet real users', 'invergis' ), 'text' => __( 'Load, failure and cost behaviour designed for up front', 'invergis' ) ),
				array( 'title' => __( 'Handover as a document written at the end', 'invergis' ), 'text' => __( 'Teams and runbooks ready before the first release', 'invergis' ) ),
			),
		),
		'erp-crm' => array(
			'title'      => __( 'ERP & CRM Services', 'invergis' ),
			'menu_title' => __( 'ERP & CRM', 'invergis' ),
			'icon'       => 'erp',
			'tagline'    => __( 'Core business platforms, implemented to be lived with.', 'invergis' ),
			'excerpt'    => __( 'Implementation, modernization, integration and support across the ERP and CRM platforms that carry your finance, supply chain, service and revenue processes.', 'invergis' ),
			'overview'   => __( 'ERP and CRM programs go wrong in the same two places: customization that cannot be upgraded, and integration treated as an afterthought. We design to the standard product wherever the process allows, keep extensions in supported extension points, and treat master data and integration as first-class workstreams. Adoption planning starts in week one, because a configured system nobody uses is a write-off.', 'invergis' ),
			'capabilities' => array(
				'ERP Implementation',
				'ERP Modernization',
				'ERP Integration',
				'ERP Customization',
				'ERP Support',
				'ERP Migration',
				'CRM Implementation',
				'CRM Integration',
				'CRM Customization',
				'CRM Analytics',
				'CRM Support',
			),
			'tech'      => array( 'SAP', 'Oracle', 'Microsoft Dynamics 365', 'NetSuite', 'Salesforce', 'ServiceNow', 'Workday', 'Integration Platforms', 'MDM' ),
			'benefits'  => array(
				array( 'title' => __( 'Upgrade-safe builds', 'invergis' ), 'text' => __( 'Extensions stay in supported patterns so vendor releases remain routine.', 'invergis' ) ),
				array( 'title' => __( 'Connected processes', 'invergis' ), 'text' => __( 'Order, service and finance flows run end to end instead of stopping at a system edge.', 'invergis' ) ),
				array( 'title' => __( 'Trustworthy master data', 'invergis' ), 'text' => __( 'Cleansing and stewardship keep the platform accurate after go-live.', 'invergis' ) ),
				array( 'title' => __( 'Real adoption', 'invergis' ), 'text' => __( 'Role-based enablement turns a delivered system into a used one.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'Platforms customized until upgrades become impossible', 'invergis' ), 'text' => __( 'Standard where the process allows, extended where it pays', 'invergis' ) ),
				array( 'title' => __( 'Master data reconciled by hand every month', 'invergis' ), 'text' => __( 'Ownership, quality rules and integration as first-class work', 'invergis' ) ),
				array( 'title' => __( 'Integration treated as an afterthought', 'invergis' ), 'text' => __( 'Interfaces designed with the process that crosses them', 'invergis' ) ),
				array( 'title' => __( 'A configured system nobody uses', 'invergis' ), 'text' => __( 'Adoption designed in from week one', 'invergis' ) ),
			),
		),
		'managed-it-services' => array(
			'title'      => __( 'Managed IT Services', 'invergis' ),
			'menu_title' => __( 'Managed IT Services', 'invergis' ),
			'icon'       => 'managed',
			'tagline'    => __( 'Run the estate reliably, at a cost you can plan around.', 'invergis' ),
			'excerpt'    => __( 'Infrastructure, application, cloud and security operations delivered against service levels — with continuous improvement built into the contract.', 'invergis' ),
			'overview'   => __( 'Good managed service is judged on the incidents that never happen. We take on the estate with a documented transition, engineer out the recurring failure modes, automate the routine, and report against service levels you can hold us to. Improvement targets are written into the engagement, so run cost trends down across the term rather than up.', 'invergis' ),
			'capabilities' => array(
				'Infrastructure Management',
				'Application Support',
				'Cloud Management',
				'Network Management',
				'IT Monitoring',
				'Help Desk',
				'Security Operations',
				'IT Operations',
				'24/7 Support',
				'Managed Infrastructure',
			),
			'tech'      => array( 'ITIL Practice', 'ServiceNow', 'Observability Stacks', 'SIEM/SOC', 'Runbook Automation', 'Patch Automation', 'Backup & DR' ),
			'benefits'  => array(
				array( 'title' => __( 'Service levels that hold', 'invergis' ), 'text' => __( 'Availability and response commitments are measured and reported, not assumed.', 'invergis' ) ),
				array( 'title' => __( 'Fewer repeat incidents', 'invergis' ), 'text' => __( 'Problem management removes causes instead of reopening the same ticket.', 'invergis' ) ),
				array( 'title' => __( 'Cost you can forecast', 'invergis' ), 'text' => __( 'Predictable operating cost with efficiency targets built into the term.', 'invergis' ) ),
				array( 'title' => __( 'Capacity returned', 'invergis' ), 'text' => __( 'Your engineers move from keeping the lights on to work that differentiates.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'Support measured by tickets closed', 'invergis' ), 'text' => __( 'Service levels tied to what the business actually feels', 'invergis' ) ),
				array( 'title' => __( 'The same incidents reopened month after month', 'invergis' ), 'text' => __( 'Problem management that removes the cause', 'invergis' ) ),
				array( 'title' => __( 'Continuous improvement promised but never funded', 'invergis' ), 'text' => __( 'Improvement written into the contract with a budget', 'invergis' ) ),
				array( 'title' => __( 'Security operations held apart from the people who run it', 'invergis' ), 'text' => __( 'One team accountable for running it and keeping it safe', 'invergis' ) ),
			),
		),
		'it-consulting' => array(
			'title'      => __( 'IT Consulting & Strategy', 'invergis' ),
			'menu_title' => __( 'IT Consulting & Strategy', 'invergis' ),
			'icon'       => 'consulting',
			'tagline'    => __( 'Decisions made with evidence, sequenced to deliver.', 'invergis' ),
			'excerpt'    => __( 'Technology strategy, architecture and roadmaps that connect investment to business outcomes — and survive contact with delivery.', 'invergis' ),
			'overview'   => __( 'We assess what you have, quantify what it costs and what it risks, and set out a sequence a delivery team can actually execute. Recommendations come with sizing, dependencies and a first ninety days. Because we deliver as well as advise, the roadmap is written by people who will be held to it.', 'invergis' ),
			'capabilities' => array(
				'IT Strategy',
				'Technology Consulting',
				'Enterprise Architecture',
				'Cloud Strategy',
				'Digital Strategy',
				'Technology Assessment',
				'IT Roadmap',
				'Solution Architecture',
				'Transformation Consulting',
			),
			'tech'      => array( 'Enterprise Architecture', 'TOGAF Practice', 'Portfolio Assessment', 'Total Cost Modelling', 'Vendor Evaluation', 'Target Operating Models' ),
			'benefits'  => array(
				array( 'title' => __( 'Investment clarity', 'invergis' ), 'text' => __( 'Every recommendation carries a cost, a benefit and a stated assumption.', 'invergis' ) ),
				array( 'title' => __( 'Risk surfaced early', 'invergis' ), 'text' => __( 'Architecture and dependency review finds the expensive surprises before funding.', 'invergis' ) ),
				array( 'title' => __( 'An executable sequence', 'invergis' ), 'text' => __( 'Roadmaps ordered by dependency and capacity, not by wish list.', 'invergis' ) ),
				array( 'title' => __( 'Board-ready framing', 'invergis' ), 'text' => __( 'Technical decisions expressed in the language executives fund.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'Strategy decks that never survive contact with delivery', 'invergis' ), 'text' => __( 'A roadmap sequenced against what teams can absorb', 'invergis' ) ),
				array( 'title' => __( 'Investment cases built on technology, not outcomes', 'invergis' ), 'text' => __( 'Every initiative tied to a measure the business owns', 'invergis' ) ),
				array( 'title' => __( 'Architecture standards nobody enforces', 'invergis' ), 'text' => __( 'Governance with the tooling and the mandate to hold', 'invergis' ) ),
				array( 'title' => __( 'Advice that leaves when the engagement ends', 'invergis' ), 'text' => __( 'Capability left behind with the people who stay', 'invergis' ) ),
			),
		),
		'it-staff-augmentation' => array(
			'title'      => __( 'IT Staff Augmentation', 'invergis' ),
			'menu_title' => __( 'IT Staff Augmentation', 'invergis' ),
			'icon'       => 'staffing',
			'tagline'    => __( 'Proven engineers, productive in days rather than months.', 'invergis' ),
			'excerpt'    => __( 'Experienced technology professionals who integrate seamlessly with your teams, accelerate delivery and provide the specialized skills you need when you need them.', 'invergis' ),
			'overview'   => __( 'Roles are filled by people who have done the work, screened technically by engineers rather than on keyword match. We size and shape the engagement to the need — a specialist inside your team, or a dedicated squad with its own delivery lead — and stay accountable for performance after the start date, not just up to it.', 'invergis' ),
			'capabilities' => array(
				'Contract Staffing',
				'Contract-to-Hire',
				'Direct Placement',
				'Dedicated Teams',
				'Technical Consultants',
				'Project-Based Resources',
				'Specialized Technology Talent',
			),
			'tech'      => array( 'Cloud Engineering', 'Data Engineering', 'AI/ML', 'Full-Stack Development', 'DevOps & SRE', 'QA Automation', 'Cybersecurity', 'ERP & CRM Consultants' ),
			'benefits'  => array(
				array( 'title' => __( 'Shortlists in days', 'invergis' ), 'text' => __( 'An engaged bench and technical screening compress time to first interview.', 'invergis' ) ),
				array( 'title' => __( 'Screened by engineers', 'invergis' ), 'text' => __( 'Candidates are assessed on the work they will do, not on résumé keywords.', 'invergis' ) ),
				array( 'title' => __( 'Flexible commercials', 'invergis' ), 'text' => __( 'Contract, conversion and permanent models with transparent rate structures.', 'invergis' ) ),
				array( 'title' => __( 'Retention that sticks', 'invergis' ), 'text' => __( 'Consultants stay supported by us, so placements last past the ramp-up.', 'invergis' ) ),
			),
			'contrast'  => array(
				array( 'title' => __( 'CVs forwarded against a keyword match', 'invergis' ), 'text' => __( 'People screened against your architecture and your domain', 'invergis' ) ),
				array( 'title' => __( 'Contractors who take three months to become useful', 'invergis' ), 'text' => __( 'Onboarding into your stack and standards from day one', 'invergis' ) ),
				array( 'title' => __( 'Knowledge that walks out when the contract ends', 'invergis' ), 'text' => __( 'Documentation and pairing that keep it in the team', 'invergis' ) ),
				array( 'title' => __( 'Headcount added to what is really a delivery problem', 'invergis' ), 'text' => __( 'The right shape of team for the constraint you have', 'invergis' ) ),
			),
		),
	);
}

/**
 * Default industry definitions, in navigation order.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_default_industries() {
	return array(
		'financial-services' => array(
			'title'      => __( 'Financial Services', 'invergis' ),
			'icon'       => 'finance',
			'tagline'    => __( 'Modernize under regulation, without pausing the business.', 'invergis' ),
			'excerpt'    => __( 'Core modernization, data governance and AI adoption for banking, capital markets and payments — delivered inside the control framework you are examined against.', 'invergis' ),
			'overview'   => __( 'Financial institutions carry decades of accumulated platform alongside the highest bar for evidence and control. We work in that reality: change delivered in auditable increments, data lineage documented as it is built, and resilience proven rather than asserted. The result is modernization your second and third lines of defence can sign.', 'invergis' ),
			'challenges' => array(
				__( 'Core platforms that constrain product launch timelines', 'invergis' ),
				__( 'Regulatory and reporting demands that grow every cycle', 'invergis' ),
				__( 'Fragmented customer data across acquired institutions', 'invergis' ),
				__( 'Fraud and financial crime patterns evolving faster than rules', 'invergis' ),
				__( 'Cost-to-income pressure from digital-native competitors', 'invergis' ),
			),
			'solutions'  => array(
				array( 'title' => __( 'Core & channel modernization', 'invergis' ), 'text' => __( 'Progressive decomposition of core systems behind stable APIs, with no big-bang cutover.', 'invergis' ) ),
				array( 'title' => __( 'Regulatory data foundations', 'invergis' ), 'text' => __( 'Governed pipelines and lineage that make reporting reproducible and defensible.', 'invergis' ) ),
				array( 'title' => __( 'AI for risk and service', 'invergis' ), 'text' => __( 'Document automation, assisted advisory and detection models with human review gates.', 'invergis' ) ),
				array( 'title' => __( 'Resilience engineering', 'invergis' ), 'text' => __( 'Tested recovery, failover and operational continuity aligned to regulatory expectations.', 'invergis' ) ),
			),
			'use_cases'  => array(
				__( 'Onboarding and KYC document processing reduced from days to minutes', 'invergis' ),
				__( 'Single customer view assembled across merged retail portfolios', 'invergis' ),
				__( 'Regulatory reporting pipeline rebuilt with full lineage and audit evidence', 'invergis' ),
				__( 'Payments platform migrated to cloud with zero-downtime cutover', 'invergis' ),
			),
		),
		'technology' => array(
			'title'      => __( 'Technology', 'invergis' ),
			'icon'       => 'technology',
			'tagline'    => __( 'Engineering capacity and platform depth for software businesses.', 'invergis' ),
			'excerpt'    => __( 'Product engineering, cloud economics and AI capability for ISVs, SaaS platforms and technology providers scaling under pressure.', 'invergis' ),
			'overview'   => __( 'Technology companies are measured on release velocity, gross margin and the credibility of the roadmap. We add senior engineering capacity without diluting standards, take on the platform work that competes with feature delivery, and bring AI capability into the product with evaluation attached. Where unit economics are the constraint, cloud and architecture work pays for itself in margin.', 'invergis' ),
			'challenges' => array(
				__( 'Roadmap commitments outpacing available engineering capacity', 'invergis' ),
				__( 'Infrastructure cost eroding gross margin as usage grows', 'invergis' ),
				__( 'Legacy single-tenant architecture blocking enterprise deals', 'invergis' ),
				__( 'AI features expected by buyers before the platform is ready', 'invergis' ),
				__( 'Security and compliance reviews slowing the enterprise sales cycle', 'invergis' ),
			),
			'solutions'  => array(
				array( 'title' => __( 'Scale-ready architecture', 'invergis' ), 'text' => __( 'Multi-tenancy, isolation and performance engineering that open the enterprise segment.', 'invergis' ) ),
				array( 'title' => __( 'Dedicated product squads', 'invergis' ), 'text' => __( 'Embedded teams that carry roadmap items end to end under your engineering standards.', 'invergis' ) ),
				array( 'title' => __( 'AI product capability', 'invergis' ), 'text' => __( 'Assistants, retrieval and automation built into the product with quality measured.', 'invergis' ) ),
				array( 'title' => __( 'Cloud unit economics', 'invergis' ), 'text' => __( 'Cost per tenant instrumented and engineered down as a first-class metric.', 'invergis' ) ),
			),
			'use_cases'  => array(
				__( 'Single-tenant platform re-architected for multi-tenant enterprise deployment', 'invergis' ),
				__( 'Infrastructure cost per customer reduced through rightsizing and redesign', 'invergis' ),
				__( 'In-product AI assistant shipped with an evaluation and guardrail framework', 'invergis' ),
				__( 'Release pipeline rebuilt to move from monthly to continuous deployment', 'invergis' ),
			),
		),
		'healthcare' => array(
			'title'      => __( 'Healthcare', 'invergis' ),
			'icon'       => 'healthcare',
			'tagline'    => __( 'Interoperable systems, protected data, better clinical time.', 'invergis' ),
			'excerpt'    => __( 'Interoperability, analytics and automation for providers and health technology organizations, engineered around patient privacy.', 'invergis' ),
			'overview'   => __( 'Clinical and administrative systems rarely fail for lack of data — they fail because it cannot move safely between them. We build interoperability on healthcare standards, automate the administrative load that pulls clinicians away from care, and treat protected health information as a design constraint from the first architecture decision.', 'invergis' ),
			'challenges' => array(
				__( 'Clinical, claims and operational data locked in separate systems', 'invergis' ),
				__( 'Administrative burden reducing time available for patient care', 'invergis' ),
				__( 'Strict privacy obligations governing every integration', 'invergis' ),
				__( 'Aging platforms that are costly to support and hard to extend', 'invergis' ),
				__( 'Patient expectations shaped by consumer digital services', 'invergis' ),
			),
			'solutions'  => array(
				array( 'title' => __( 'Standards-based interoperability', 'invergis' ), 'text' => __( 'HL7 and FHIR integration that lets records move between systems safely.', 'invergis' ) ),
				array( 'title' => __( 'Administrative automation', 'invergis' ), 'text' => __( 'Intake, coding support and documentation workflows automated with review in the loop.', 'invergis' ) ),
				array( 'title' => __( 'Population analytics', 'invergis' ), 'text' => __( 'Governed data platforms supporting quality, cost and outcome measurement.', 'invergis' ) ),
				array( 'title' => __( 'Patient digital experience', 'invergis' ), 'text' => __( 'Accessible scheduling, results and communication across web and mobile.', 'invergis' ) ),
			),
			'use_cases'  => array(
				__( 'FHIR integration layer connecting EHR, scheduling and billing platforms', 'invergis' ),
				__( 'Prior-authorization document handling automated with clinician review', 'invergis' ),
				__( 'Population health analytics platform built on governed clinical data', 'invergis' ),
				__( 'Patient portal rebuilt to accessibility standards across devices', 'invergis' ),
			),
		),
		'insurance' => array(
			'title'      => __( 'Insurance', 'invergis' ),
			'icon'       => 'insurance',
			'tagline'    => __( 'Faster underwriting and claims, on platforms built to change.', 'invergis' ),
			'excerpt'    => __( 'Policy and claims modernization, intelligent document processing and analytics for carriers, brokers and MGAs.', 'invergis' ),
			'overview'   => __( 'Insurance runs on documents and decisions. We modernize policy and claims platforms so product change is a configuration exercise rather than a release program, and apply AI where the volume actually sits — submissions, evidence, correspondence — with the audit trail regulators and reinsurers expect.', 'invergis' ),
			'challenges' => array(
				__( 'Manual document handling dominating underwriting and claims cycle time', 'invergis' ),
				__( 'Legacy policy administration slowing product launches', 'invergis' ),
				__( 'Pricing sophistication limited by fragmented data', 'invergis' ),
				__( 'Rising loss adjustment expense across the claims lifecycle', 'invergis' ),
				__( 'Broker and customer expectations of self-service', 'invergis' ),
			),
			'solutions'  => array(
				array( 'title' => __( 'Policy platform modernization', 'invergis' ), 'text' => __( 'Configurable product structures that shorten time to market for new lines.', 'invergis' ) ),
				array( 'title' => __( 'Intelligent document processing', 'invergis' ), 'text' => __( 'Submission and claims evidence extracted, validated and routed automatically.', 'invergis' ) ),
				array( 'title' => __( 'Pricing & risk analytics', 'invergis' ), 'text' => __( 'Unified exposure and claims data supporting sharper technical pricing.', 'invergis' ) ),
				array( 'title' => __( 'Digital distribution', 'invergis' ), 'text' => __( 'Broker and policyholder portals integrated with core administration.', 'invergis' ) ),
			),
			'use_cases'  => array(
				__( 'Submission intake automated with straight-through processing for clean risks', 'invergis' ),
				__( 'Claims triage model routing complex losses to senior adjusters first', 'invergis' ),
				__( 'Policy administration migrated to a configurable modern platform', 'invergis' ),
				__( 'Broker portal delivering quote, bind and document self-service', 'invergis' ),
			),
		),
		'retail-ecommerce' => array(
			'title'      => __( 'Retail & E-Commerce', 'invergis' ),
			'icon'       => 'retail',
			'tagline'    => __( 'Commerce that holds up at peak and converts the rest of the year.', 'invergis' ),
			'excerpt'    => __( 'Composable commerce, unified customer data and supply chain visibility for retail and direct-to-consumer brands.', 'invergis' ),
			'overview'   => __( 'Retail technology is judged twice: on the busiest day of the year, and on the conversion rate every other day. We build commerce platforms that scale elastically through peak, unify customer and inventory data across channels, and make personalization something you operate rather than a project you finish.', 'invergis' ),
			'challenges' => array(
				__( 'Peak-season traffic exceeding platform capacity', 'invergis' ),
				__( 'Channel data separated between store, web and marketplace', 'invergis' ),
				__( 'Inventory accuracy undermining fulfilment promises', 'invergis' ),
				__( 'Margin pressure from fulfilment and returns cost', 'invergis' ),
				__( 'Personalization limited by fragmented customer profiles', 'invergis' ),
			),
			'solutions'  => array(
				array( 'title' => __( 'Composable commerce', 'invergis' ), 'text' => __( 'Headless architecture that scales through peak and separates release from risk.', 'invergis' ) ),
				array( 'title' => __( 'Unified customer data', 'invergis' ), 'text' => __( 'One profile across channels, powering segmentation and lifecycle marketing.', 'invergis' ) ),
				array( 'title' => __( 'Supply chain visibility', 'invergis' ), 'text' => __( 'Accurate, near-real-time inventory across stores, warehouses and partners.', 'invergis' ) ),
				array( 'title' => __( 'Conversion optimization', 'invergis' ), 'text' => __( 'Research and experimentation programs run against revenue, not opinion.', 'invergis' ) ),
			),
			'use_cases'  => array(
				__( 'Headless storefront delivering sub-second pages through peak trading', 'invergis' ),
				__( 'Customer data platform unifying store, web and marketplace identity', 'invergis' ),
				__( 'Inventory visibility service enabling accurate ship-from-store promises', 'invergis' ),
				__( 'Checkout redesign informed by session analytics and usability testing', 'invergis' ),
			),
		),
		'communications' => array(
			'title'      => __( 'Communications', 'invergis' ),
			'icon'       => 'communications',
			'tagline'    => __( 'Automate operations, monetize the network faster.', 'invergis' ),
			'excerpt'    => __( 'OSS/BSS modernization, network data analytics and service automation for communications and media providers.', 'invergis' ),
			'overview'   => __( 'Communications providers carry heavy operational estates and thin margins per subscriber, which puts automation at the centre of every business case. We modernize order-to-activate paths, put network and service data to work in analytics, and reduce the manual intervention that drives both cost and churn.', 'invergis' ),
			'challenges' => array(
				__( 'Complex OSS/BSS estates slowing product and pricing change', 'invergis' ),
				__( 'Manual intervention across the order-to-activate journey', 'invergis' ),
				__( 'Network and service data underused for operational decisions', 'invergis' ),
				__( 'Churn driven by service quality and support experience', 'invergis' ),
				__( 'Capital pressure demanding measurable operational savings', 'invergis' ),
			),
			'solutions'  => array(
				array( 'title' => __( 'OSS/BSS modernization', 'invergis' ), 'text' => __( 'Decoupled service layers that make product and pricing change routine.', 'invergis' ) ),
				array( 'title' => __( 'Service automation', 'invergis' ), 'text' => __( 'Order-to-activate flows automated end to end with exception handling.', 'invergis' ) ),
				array( 'title' => __( 'Network analytics', 'invergis' ), 'text' => __( 'Telemetry converted into capacity, quality and assurance decisions.', 'invergis' ) ),
				array( 'title' => __( 'Customer operations AI', 'invergis' ), 'text' => __( 'Assisted support and intent routing that shorten handling time.', 'invergis' ) ),
			),
			'use_cases'  => array(
				__( 'Order-to-activate automation removing manual steps from provisioning', 'invergis' ),
				__( 'Network telemetry platform supporting proactive fault detection', 'invergis' ),
				__( 'Support assistant deflecting routine contact with accurate answers', 'invergis' ),
				__( 'Billing platform integration simplified behind a stable API layer', 'invergis' ),
			),
		),
		'public-sector' => array(
			'title'      => __( 'Public Sector', 'invergis' ),
			'icon'       => 'public-sector',
			'tagline'    => __( 'Services the public can actually use, delivered inside the rules.', 'invergis' ),
			'excerpt'    => __( 'Legacy replacement, service design and data sharing for government bodies and public institutions — scoped to be procured, built to be accessible, and documented to be handed over.', 'invergis' ),
			'overview'   => __( 'Public bodies run systems older than the policies they now have to deliver, and every change is made in the open. We work the way that requires. Scope is shaped so it can be procured and governed. Accessibility is a requirement from the first sprint, not an audit before launch. Delivery is broken into increments that each stand on their own, so a change of priority does not strand you mid-migration. And everything we build is documented for your team to own, because the supplier who holds the knowledge holds the service.', 'invergis' ),
			'challenges' => array(
				__( 'Systems of record running on platforms that are out of support', 'invergis' ),
				__( 'Procurement cycles longer than the technology being procured', 'invergis' ),
				__( 'Accessibility and inclusion as a legal duty, not an aspiration', 'invergis' ),
				__( 'Citizen data held in departments that have no route to share it', 'invergis' ),
				__( 'Delivery and spend examined in public, long after the decisions', 'invergis' ),
			),
			'solutions'  => array(
				array( 'title' => __( 'Legacy replacement in stages', 'invergis' ), 'text' => __( 'Old systems retired behind stable interfaces, so a paused year does not leave you half-migrated.', 'invergis' ) ),
				array( 'title' => __( 'Accessible by construction', 'invergis' ), 'text' => __( 'WCAG AA designed in and tested with assistive technology, not retrofitted before launch.', 'invergis' ) ),
				array( 'title' => __( 'Data sharing with governance', 'invergis' ), 'text' => __( 'Interoperability between departments with consent, lineage and retention made explicit.', 'invergis' ) ),
				array( 'title' => __( 'Built to hand over', 'invergis' ), 'text' => __( 'Open documentation and knowledge transfer, so the service outlives the contract.', 'invergis' ) ),
			),
			'use_cases'  => array(
				__( 'Replacing a paper application process with an accessible online service', 'invergis' ),
				__( 'Moving case management off an unsupported platform without a service break', 'invergis' ),
				__( 'Joining departmental data into one view under a documented sharing agreement', 'invergis' ),
				__( 'Putting governed, documented APIs in place of a legacy integration layer', 'invergis' ),
			),
		),
		'logistics-hospitality' => array(
			'title'      => __( 'Logistics and Hospitality', 'invergis' ),
			'icon'       => 'logistics',
			'tagline'    => __( 'Built for the week the volume triples.', 'invergis' ),
			'excerpt'    => __( 'Visibility, scheduling and guest experience platforms for transport, warehousing, travel and hospitality operators — sized for the peak rather than the average.', 'invergis' ),
			'overview'   => __( 'Both of these businesses are judged on the worst day rather than the average one: the peak week, the disrupted route, the property at full occupancy. That is what we design for. Capacity that follows demand instead of a provisioning ticket. Visibility that holds up when a carrier or a channel goes quiet. Integration with the transport, warehouse and property systems you already run, rather than a proposal to replace them — because the system that gets ripped out at peak is the one nobody trusts.', 'invergis' ),
			'challenges' => array(
				__( 'Demand peaks many times the baseline, on dates everybody already knows', 'invergis' ),
				__( 'No single view across carriers, warehouses, channels or properties', 'invergis' ),
				__( 'Scheduling and allocation still carried by a few people and a spreadsheet', 'invergis' ),
				__( 'Margin per shipment or per room thin enough that cost per transaction decides', 'invergis' ),
				__( 'Transport, warehouse and property systems never designed to interoperate', 'invergis' ),
			),
			'solutions'  => array(
				array( 'title' => __( 'One operating picture', 'invergis' ), 'text' => __( 'Movements, stock and bookings in one view, assembled from the systems already in place.', 'invergis' ) ),
				array( 'title' => __( 'Capacity that follows demand', 'invergis' ), 'text' => __( 'Architecture sized and load tested against the peak week, not the quarterly average.', 'invergis' ) ),
				array( 'title' => __( 'Assisted scheduling', 'invergis' ), 'text' => __( 'Decision support for routing, labour and inventory, with the manual override always there.', 'invergis' ) ),
				array( 'title' => __( 'Joined-up guest experience', 'invergis' ), 'text' => __( 'Booking, self-service and messaging connected across the channels people actually use.', 'invergis' ) ),
			),
			'use_cases'  => array(
				__( 'Unifying shipment tracking across carriers into one customer-facing view', 'invergis' ),
				__( 'Load testing and re-architecting a platform ahead of the peak season', 'invergis' ),
				__( 'Replacing manual route and labour scheduling with assisted allocation', 'invergis' ),
				__( 'Integrating property, booking and loyalty systems behind one guest profile', 'invergis' ),
			),
		),
	);
}

/**
 * The five-stage delivery approach.
 *
 * One source for three renderings: the compact timeline on the homepage and
 * service pages reads `number`, `title` and `text`; the About page's Our
 * Approach section also reads `marker`, `lead` and `outputs`, so a phase is
 * edited once and both stay in step.
 *
 * `outputs` is what the client is actually left holding at the end of a phase.
 * It is deliberately concrete — a phase nobody can name the output of is a
 * phase that cannot be held to anything.
 *
 * @return array<int,array<string,mixed>>
 */
function invergis_default_approach() {
	$approach = array(
		array(
			'number'  => '01',
			'title'   => __( 'Discover', 'invergis' ),
			'marker'  => __( 'Weeks 1–3', 'invergis' ),
			'text'    => __( 'We assess the estate, the economics and the constraints that are real, then agree the outcomes success will be measured against.', 'invergis' ),
			'lead'    => __( 'We start with the estate as it runs, not as the documentation describes it: what is actually deployed, what it costs to keep alive, and which constraints are genuine rather than habit. Then we agree — in writing, in numbers — what this work has to be worth.', 'invergis' ),
			'outputs' => array(
				__( 'A mapped estate with its real dependencies and risks', 'invergis' ),
				__( 'The current run cost, measured rather than estimated', 'invergis' ),
				__( 'Named outcomes and the figures they will be judged on', 'invergis' ),
			),
		),
		array(
			'number'  => '02',
			'title'   => __( 'Strategize', 'invergis' ),
			'marker'  => __( 'Weeks 3–6', 'invergis' ),
			'text'    => __( 'Architecture, sequencing and a business case sized to your capacity — a plan the delivery team can commit to.', 'invergis' ),
			'lead'    => __( 'A target architecture is only useful with a credible route to it. We sequence the work so the early increments fund and de-risk the later ones, and we size the plan against the change your organization can absorb — not against the change a slide can describe.', 'invergis' ),
			'outputs' => array(
				__( 'A target architecture and the sequence that reaches it', 'invergis' ),
				__( 'A business case sized to your capacity to absorb change', 'invergis' ),
				__( 'A delivery plan the engineers who will build it have agreed to', 'invergis' ),
			),
		),
		array(
			'number'  => '03',
			'title'   => __( 'Build', 'invergis' ),
			'marker'  => __( 'Two-week cycles', 'invergis' ),
			'text'    => __( 'Short cycles with working software at the end of each, quality engineered in and progress visible throughout.', 'invergis' ),
			'lead'    => __( 'Every cycle ends with something that runs. Tests, pipelines and observability are part of the increment rather than a phase that gets cut when the date tightens, and your team sees the same board we do — so progress is something you can check, not something you are told.', 'invergis' ),
			'outputs' => array(
				__( 'Working software at the end of every cycle', 'invergis' ),
				__( 'Tests, pipelines and observability built in, not retrofitted', 'invergis' ),
				__( 'Progress against the agreed outcomes, visible on your side', 'invergis' ),
			),
		),
		array(
			'number'  => '04',
			'title'   => __( 'Transform', 'invergis' ),
			'marker'  => __( 'Rollout window', 'invergis' ),
			'text'    => __( 'Rollout, migration and enablement so the change is adopted by the people whose work it alters.', 'invergis' ),
			'lead'    => __( 'Go-live is the point most risk actually arrives. We rehearse the migration, test the way back as carefully as the way forward, and train the people whose day the system changes — because a platform nobody has adopted has not delivered anything yet.', 'invergis' ),
			'outputs' => array(
				__( 'A rehearsed migration with a rollback that has been tested', 'invergis' ),
				__( 'Your people trained on the work as it now is', 'invergis' ),
				__( 'Run-books and ownership handed to the team that keeps it running', 'invergis' ),
			),
		),
		array(
			'number'  => '05',
			'title'   => __( 'Optimize', 'invergis' ),
			'marker'  => __( 'Continuing', 'invergis' ),
			'text'    => __( 'Measure against the outcomes agreed at the start, then tune cost, performance and capability on a continuing cycle.', 'invergis' ),
			'lead'    => __( 'We come back to the numbers set in Discover and report against them, including where we fell short. From there it is a standing cycle: tune what costs too much, harden what breaks, and price the next increment honestly enough that you can decline it.', 'invergis' ),
			'outputs' => array(
				__( 'Measurement against the outcomes agreed at the start', 'invergis' ),
				__( 'Cost, performance and reliability tuned on a regular cycle', 'invergis' ),
				__( 'A priced roadmap for the next increment', 'invergis' ),
			),
		),
	);

	/**
	 * Filter the delivery phases.
	 *
	 * @param array $approach Each phase: number, title, marker, text, lead, outputs.
	 */
	return apply_filters( 'invergis_default_approach', $approach );
}

/**
 * Differentiators shown in the "Why Organizations Choose Us" section.
 *
 * @return array<int,array<string,string>>
 */
function invergis_default_differentiators() {
	return array(
		array(
			'icon'  => 'expertise',
			'title' => __( 'Deep Technology Expertise', 'invergis' ),
			'text'  => __( 'Practitioners across cloud, data, AI and enterprise platforms who have delivered the work they advise on.', 'invergis' ),
		),
		array(
			'icon'  => 'business',
			'title' => __( 'Business-Focused Approach', 'invergis' ),
			'text'  => __( 'Every engagement is framed against a business outcome and measured on it, not on activity delivered.', 'invergis' ),
		),
		array(
			'icon'  => 'flexible',
			'title' => __( 'Flexible Engagement Models', 'invergis' ),
			'text'  => __( 'Project, managed service, dedicated team or embedded specialists — shaped to how you need to buy.', 'invergis' ),
		),
		array(
			'icon'  => 'innovation',
			'title' => __( 'Innovation First', 'invergis' ),
			'text'  => __( 'Emerging technology evaluated against your economics before it reaches your roadmap.', 'invergis' ),
		),
		array(
			'icon'  => 'scalable',
			'title' => __( 'Scalable Solutions', 'invergis' ),
			'text'  => __( 'Architecture sized for the next order of magnitude, so growth does not trigger a rewrite.', 'invergis' ),
		),
		array(
			'icon'  => 'partnership',
			'title' => __( 'Long-Term Partnership', 'invergis' ),
			'text'  => __( 'Teams that stay accountable after go-live, when the value is actually realized.', 'invergis' ),
		),
	);
}

/**
 * The same section, argued for a candidate rather than a buyer.
 *
 * The client reasons talk about engagement models and your economics, which
 * answers the wrong question on a careers page. These answer what the work is
 * actually like to do.
 *
 * @return array<int,array<string,string>>
 */
function invergis_default_candidate_reasons() {
	$reasons = array(
		array(
			'icon'  => 'product',
			'title' => __( 'Work That Reaches Production', 'invergis' ),
			'text'  => __( 'Client systems that real users depend on, not internal pilots that quietly stop being mentioned.', 'invergis' ),
		),
		array(
			'icon'  => 'expertise',
			'title' => __( 'Depth, Not Just Breadth', 'invergis' ),
			'text'  => __( 'Long enough on a platform to get genuinely good at it, instead of a new stack every quarter.', 'invergis' ),
		),
		array(
			'icon'  => 'user',
			'title' => __( 'Your Name On The Work', 'invergis' ),
			'text'  => __( 'One named owner per workstream, so what you build is yours and the client knows who built it.', 'invergis' ),
		),
		array(
			'icon'  => 'innovation',
			'title' => __( 'Room To Make The Call', 'invergis' ),
			'text'  => __( 'Engineers in the architecture decisions they will have to live with, not handed a ticket queue.', 'invergis' ),
		),
		array(
			'icon'  => 'partnership',
			'title' => __( 'Teams That Teach', 'invergis' ),
			'text'  => __( 'Review, pairing and handover treated as part of delivery, because someone maintains this after you.', 'invergis' ),
		),
		array(
			'icon'  => 'level',
			'title' => __( 'Progression You Can See', 'invergis' ),
			'text'  => __( 'What the next level asks of you written down, and reviewed on a schedule rather than on request.', 'invergis' ),
		),
	);

	/**
	 * Filter the candidate-facing reasons on the careers page.
	 *
	 * @param array $reasons Each reason: icon, title, text.
	 */
	return apply_filters( 'invergis_default_candidate_reasons', $reasons );
}

/**
 * Technology pillars for the dark "Technology Built for What's Next" section.
 *
 * @return array<int,array<string,string>>
 */
function invergis_default_capabilities() {
	return array(
		array( 'icon' => 'ai', 'title' => __( 'AI & Generative AI', 'invergis' ), 'text' => __( 'Assistants, retrieval and automation built on your own data.', 'invergis' ) ),
		array( 'icon' => 'cloud', 'title' => __( 'Cloud & Infrastructure', 'invergis' ), 'text' => __( 'Governed landing zones across AWS, Azure and Google Cloud.', 'invergis' ) ),
		array( 'icon' => 'data', 'title' => __( 'Data & Analytics', 'invergis' ), 'text' => __( 'Modern platforms, governed pipelines, decision-ready models.', 'invergis' ) ),
		array( 'icon' => 'product', 'title' => __( 'Digital Engineering', 'invergis' ), 'text' => __( 'Product teams shipping quality software on short cycles.', 'invergis' ) ),
		array( 'icon' => 'erp', 'title' => __( 'Enterprise Applications', 'invergis' ), 'text' => __( 'ERP and CRM platforms implemented to stay upgradeable.', 'invergis' ) ),
		array( 'icon' => 'automation', 'title' => __( 'Automation', 'invergis' ), 'text' => __( 'Process, infrastructure and operations automation at scale.', 'invergis' ) ),
		array( 'icon' => 'security', 'title' => __( 'Cybersecurity', 'invergis' ), 'text' => __( 'Security engineering and operations woven into delivery.', 'invergis' ) ),
		array( 'icon' => 'experience', 'title' => __( 'Digital Experience', 'invergis' ), 'text' => __( 'Research-led design systems across web, mobile and commerce.', 'invergis' ) ),
	);
}

/**
 * The About page's narrative, vision and mission.
 *
 * @return array<string,mixed>
 */
function invergis_default_about() {
	$about = array(
		'story' => array(
			__( 'We are a technology consulting and digital solutions company helping organizations modernize their businesses, optimize operations, and create meaningful digital experiences. Our expertise spans artificial intelligence, cloud, data, digital engineering, enterprise applications, managed IT services, and technology consulting.', 'invergis' ),
			__( 'We were built around a straightforward observation: most enterprise technology programs do not fail on technology. They fail on sequencing, on ownership, and on the distance between the people who decide and the people who deliver. So we work the way durable systems actually get built — understand the economics before the architecture, ship in slices that prove value, and stay accountable after go-live, when the benefit is realized rather than forecast.', 'invergis' ),
			__( 'That means we are as comfortable in a steering committee as in a pull request. The same team that sizes the business case writes the code, runs the platform and answers for the service level. Nothing is handed over a wall, because there is no wall.', 'invergis' ),
		),
		'stats' => array(
			array( 'value' => __( '10', 'invergis' ), 'label' => __( 'Connected practices, one accountable team', 'invergis' ) ),
			array( 'value' => __( '8', 'invergis' ), 'label' => __( 'Industries with regulation we design for', 'invergis' ) ),
			array( 'value' => __( '24/7', 'invergis' ), 'label' => __( 'Managed operations against agreed service levels', 'invergis' ) ),
			array( 'value' => __( '100%', 'invergis' ), 'label' => __( 'Of engagements measured against outcomes set at the start', 'invergis' ) ),
		),
		'vision' => array(
			'statement' => __( 'A world where enterprise technology is an advantage the business can feel, not an estate it has to work around.', 'invergis' ),
			'text'      => __( 'Most organizations carry more technology than they can use. We want to be the partner that turns that estate into leverage — systems that respond to the market rather than constrain it, and teams that can change them safely.', 'invergis' ),
		),
		'mission' => array(
			'statement' => __( 'To modernize the systems enterprises depend on, and to prove the value of every step while we do it.', 'invergis' ),
			'text'      => __( 'We bring architecture, engineering and delivery discipline to the work others leave as a slide — and we stay long enough to be measured on whether it worked.', 'invergis' ),
		),
	);

	/**
	 * Filter the About page's narrative, figures, vision and mission.
	 *
	 * @param array $about Keys: story, stats, vision, mission.
	 */
	return apply_filters( 'invergis_default_about', $about );
}

/**
 * The principles the work is held to.
 *
 * @return array<int,array<string,string>>
 */
function invergis_default_values() {
	$values = array(
		array(
			'icon'  => 'check',
			'title' => __( 'Outcomes over output', 'invergis' ),
			'text'  => __( 'A delivered feature is not a result. We agree the measure before the work starts and report against it after go-live, including when it says we were wrong.', 'invergis' ),
		),
		array(
			'icon'  => 'expertise',
			'title' => __( 'Engineering rigour', 'invergis' ),
			'text'  => __( 'Tests, pipelines, observability and documented decisions are part of the work, not a phase that gets cut when the date moves.', 'invergis' ),
		),
		array(
			'icon'  => 'partnership',
			'title' => __( 'Straight answers', 'invergis' ),
			'text'  => __( 'We say what a plan will cost, what it will not solve, and where the risk actually sits — early, while there is still room to change course.', 'invergis' ),
		),
		array(
			'icon'  => 'security',
			'title' => __( 'Security and compliance by default', 'invergis' ),
			'text'  => __( 'Regulated work sets the standard for all of it. Controls, auditability and traceability are designed in rather than evidenced afterwards.', 'invergis' ),
		),
		array(
			'icon'  => 'innovation',
			'title' => __( 'Curiosity with judgement', 'invergis' ),
			'text'  => __( 'We adopt new technology when it earns its place against the problem in front of us, and we are happy to argue that the boring option is the right one.', 'invergis' ),
		),
		array(
			'icon'  => 'business',
			'title' => __( 'Ownership that outlasts us', 'invergis' ),
			'text'  => __( 'We build so your teams can run it, and we leave the knowledge behind — in the code, the runbooks and the people who stay.', 'invergis' ),
		),
	);

	/**
	 * Filter the core values shown on the About page.
	 *
	 * @param array $values Each with icon, title and text.
	 */
	return apply_filters( 'invergis_default_values', $values );
}

/**
 * How the team works day to day.
 *
 * @return array<int,array<string,string>>
 */
function invergis_default_culture() {
	$culture = array(
		array(
			'icon'  => 'product',
			'title' => __( 'Small teams, real ownership', 'invergis' ),
			'text'  => __( 'Engineers own a service end to end — design, delivery, operation. Decisions are made close to the work by the people who will live with them.', 'invergis' ),
		),
		array(
			'icon'  => 'flexible',
			'title' => __( 'Remote-first, deliberately', 'invergis' ),
			'text'  => __( 'Written thinking before meetings, decisions recorded where anyone can find them, and hours that fit the life around them rather than a seating plan.', 'invergis' ),
		),
		array(
			'icon'  => 'consulting',
			'title' => __( 'Time to go deep', 'invergis' ),
			'text'  => __( 'Certifications, conference time and a learning budget are funded, and paying down technical debt is scheduled work rather than something done at the weekend.', 'invergis' ),
		),
		array(
			'icon'  => 'expertise',
			'title' => __( 'Feedback without theatre', 'invergis' ),
			'text'  => __( 'Reviews are about the work. Disagreement is expected, argued on evidence and settled — then everyone commits to the decision.', 'invergis' ),
		),
		array(
			'icon'  => 'partnership',
			'title' => __( 'Different rooms, better answers', 'invergis' ),
			'text'  => __( 'We hire across backgrounds and geographies because the systems we build serve people who are nothing like any one of us.', 'invergis' ),
		),
		array(
			'icon'  => 'scalable',
			'title' => __( 'Sustainable pace', 'invergis' ),
			'text'  => __( 'Sequenced delivery and honest estimates exist so the plan holds without crunch. On-call is staffed and compensated, not absorbed.', 'invergis' ),
		),
	);

	/**
	 * Filter the work-culture pillars shown on the About page.
	 *
	 * @param array $culture Each with icon, title and text.
	 */
	return apply_filters( 'invergis_default_culture', $culture );
}
