<?php
/**
 * What each capability actually involves.
 *
 * A service page names its capabilities; this is what sits behind each name —
 * a page of its own at /services/<service>/<capability>/, so a visitor who
 * came looking for "Legacy Modernization" lands on something about legacy
 * modernization rather than on a heading part-way down a longer page.
 *
 * Keyed by service slug, then by capability name exactly as the service lists
 * it, so the two cannot drift: a capability renamed in the service's list and
 * not here simply has no page, and the service page links to its anchor as
 * before rather than to a dead URL.
 *
 * Each entry carries:
 *   summary  — one line, used as the excerpt and under the page title
 *   overview — a paragraph on what the work is and why it is done this way
 *   includes — what the engagement actually covers
 *   outcomes — what the client is left holding
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * The capability detail, keyed by service slug then capability name.
 *
 * @return array<string,array<string,array<string,mixed>>>
 */
function invergis_capability_content() {
	static $content = null;

	if ( null !== $content ) {
		return $content;
	}

	$content = array();

	$services = array(
		'digital-transformation',
		'cloud',
		'data-analytics',
		'artificial-intelligence',
		'digital-experience',
		'product-engineering',
		'erp-crm',
		'managed-it-services',
		'it-consulting',
		'it-staff-augmentation',
	);

	foreach ( $services as $slug ) {
		$content[ $slug ] = call_user_func( 'invergis_capabilities_' . str_replace( '-', '_', $slug ) );
	}

	/**
	 * Filter the capability detail.
	 *
	 * @param array $content Service slug => capability name => detail.
	 */
	return apply_filters( 'invergis_capability_content', $content );
}

/**
 * Digital Transformation & Modernization.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_digital_transformation() {
	return array(
		'Digital Strategy' => array(
			'summary'  => __( 'Decide what to change, in what order, and what it has to be worth.', 'invergis' ),
			'overview' => __( 'Most transformation programmes fail on sequencing rather than on technology. We start from the economics — what the estate costs to run, where revenue is lost to friction, what the business has the capacity to absorb — and turn that into an ordered plan with a number against each step. The output is short enough to be argued with and specific enough to fund.', 'invergis' ),
			'includes' => array(
				__( 'A current-state read of the estate, its run cost and its constraints', 'invergis' ),
				__( 'Opportunity sizing: where value is actually recoverable, and how much', 'invergis' ),
				__( 'A sequenced roadmap where early increments de-risk and fund the later ones', 'invergis' ),
				__( 'A business case with the assumptions written down, not buried', 'invergis' ),
				__( 'A governance model that says who decides what, and how fast', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A plan the delivery team has reviewed and can commit to', 'invergis' ),
				__( 'Named outcomes with the figures they will be measured against', 'invergis' ),
				__( 'A defensible answer to "why this, why now, why in this order"', 'invergis' ),
			),
		),
		'Legacy Modernization' => array(
			'summary'  => __( 'Move off systems that still work but cost too much to keep.', 'invergis' ),
			'overview' => __( 'A legacy system is rarely broken — it is expensive, slow to change, and known to fewer people every year. We treat modernization as risk management: establish what the system actually does (including the behaviour nobody documented), choose per component between rehosting, rewriting and retiring, and move in slices that can each be reversed. The business keeps running throughout.', 'invergis' ),
			'includes' => array(
				__( 'Behavioural discovery: what the system does, including the undocumented parts', 'invergis' ),
				__( 'A component-by-component call between rehost, refactor, rewrite and retire', 'invergis' ),
				__( 'Strangler-pattern delivery, so old and new run side by side', 'invergis' ),
				__( 'Data migration with reconciliation, rehearsed before it is real', 'invergis' ),
				__( 'A tested route back for every cutover', 'invergis' ),
			),
			'outcomes' => array(
				__( 'The old system decommissioned, not left running "just in case"', 'invergis' ),
				__( 'Run cost and change lead time measurably lower', 'invergis' ),
				__( 'Knowledge in code and run-books rather than in two people\'s heads', 'invergis' ),
			),
		),
		'Application Modernization' => array(
			'summary'  => __( 'Rebuild the applications the business depends on, without a big-bang release.', 'invergis' ),
			'overview' => __( 'Applications age in specific ways: a framework nobody upgrades, a deployment that takes a weekend, tests that were never written. We modernize against those specifics rather than rewriting wholesale — separating the parts worth keeping from the parts that are holding everything else back, and getting each one to a state where changing it is routine.', 'invergis' ),
			'includes' => array(
				__( 'An assessment of each application against change cost, risk and business value', 'invergis' ),
				__( 'Framework and runtime upgrades, taken in steps that each ship', 'invergis' ),
				__( 'Decomposition of the parts that genuinely need to scale separately', 'invergis' ),
				__( 'Automated build, test and deployment before any behaviour changes', 'invergis' ),
				__( 'Observability, so the new version can be proven equivalent to the old', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Releases measured in minutes rather than weekends', 'invergis' ),
				__( 'A supported, patchable stack with the security exposure that implies', 'invergis' ),
				__( 'Changes that can be made by any engineer, not only the original author', 'invergis' ),
			),
		),
		'Process Automation' => array(
			'summary'  => __( 'Take the manual steps out of the work, starting with the ones that cost most.', 'invergis' ),
			'overview' => __( 'Automation goes wrong when it encodes a bad process. We map what actually happens — including the spreadsheets and the emails that are load-bearing — fix the process where it is the problem, and automate what remains. The bar for automating a step is that it is repetitive, rule-based and high enough volume that the automation pays for its own maintenance.', 'invergis' ),
			'includes' => array(
				__( 'Process mapping from what people do, not from what the manual says', 'invergis' ),
				__( 'A ranked list by effort saved against cost to build and maintain', 'invergis' ),
				__( 'Workflow, integration and RPA where each genuinely fits', 'invergis' ),
				__( 'Exception handling designed in, because the edge cases are the work', 'invergis' ),
				__( 'Monitoring, so a silently failing automation is noticed', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Hours returned to the people doing the work, measured before and after', 'invergis' ),
				__( 'Fewer handoffs, and fewer errors introduced at them', 'invergis' ),
				__( 'Throughput that holds when volume rises', 'invergis' ),
			),
		),
		'Technology Modernization' => array(
			'summary'  => __( 'Bring the platform underneath the applications up to something current.', 'invergis' ),
			'overview' => __( 'Applications can only be as modern as what they run on. This is the work below them: operating systems and runtimes still receiving patches, databases on supported versions, networking and identity that a current security posture assumes. It is unglamorous and it is what makes everything above it possible.', 'invergis' ),
			'includes' => array(
				__( 'An inventory of versions, support dates and what depends on each', 'invergis' ),
				__( 'Upgrade paths sequenced by dependency, not by convenience', 'invergis' ),
				__( 'Database and middleware migration with performance proven beforehand', 'invergis' ),
				__( 'Identity, networking and certificate management brought to current practice', 'invergis' ),
				__( 'Infrastructure defined as code, so the next upgrade is cheaper', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Nothing critical running on an unsupported version', 'invergis' ),
				__( 'A platform that stops blocking the changes above it', 'invergis' ),
				__( 'Upgrades that become routine rather than projects', 'invergis' ),
			),
		),
		'Digital Operating Models' => array(
			'summary'  => __( 'Change how teams are organised, so the technology change holds.', 'invergis' ),
			'overview' => __( 'New platforms delivered into an old operating model revert. This is the organisational side of transformation: who owns a service end to end, how funding works when the work is continuous rather than project-shaped, what a team needs to be able to ship without asking three other teams first. It is usually the part that decides whether the rest lasts.', 'invergis' ),
			'includes' => array(
				__( 'Team design around services and products rather than around technologies', 'invergis' ),
				__( 'Ownership and on-call boundaries that match those teams', 'invergis' ),
				__( 'Funding and planning models suited to continuous delivery', 'invergis' ),
				__( 'The platform capabilities a team needs to be genuinely autonomous', 'invergis' ),
				__( 'Metrics that measure flow and reliability, not utilisation', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Teams that can ship without a queue of cross-team dependencies', 'invergis' ),
				__( 'Decisions made at the level that holds the context', 'invergis' ),
				__( 'A change that survives the end of the programme', 'invergis' ),
			),
		),
		'Enterprise Transformation' => array(
			'summary'  => __( 'Run the whole programme — technology, process and people — to a measured end.', 'invergis' ),
			'overview' => __( 'When the change spans platforms, processes and several parts of the business at once, the hard part is coherence: keeping the workstreams pointed at the same outcomes, sequencing them so they do not block each other, and reporting honestly enough that problems surface while they are still cheap. We run the programme and stay accountable for the numbers agreed at the start.', 'invergis' ),
			'includes' => array(
				__( 'A programme structure with the dependencies between workstreams made explicit', 'invergis' ),
				__( 'Architecture governance light enough to be used rather than routed around', 'invergis' ),
				__( 'Change and adoption planning for the people whose work alters', 'invergis' ),
				__( 'Benefit tracking against the original business case, including where it misses', 'invergis' ),
				__( 'Risk management that escalates early rather than at the deadline', 'invergis' ),
			),
			'outcomes' => array(
				__( 'One plan the whole programme is working to', 'invergis' ),
				__( 'Progress you can check rather than be told about', 'invergis' ),
				__( 'Benefits measured after go-live, not forecast before it', 'invergis' ),
			),
		),
	);
}

/**
 * The detail for one capability of one service, if it has any.
 *
 * @param string $service_slug Service slug.
 * @param string $name         Capability name, as the service lists it.
 * @return array<string,mixed>|null
 */
function invergis_capability_detail( $service_slug, $name ) {
	$content = invergis_capability_content();

	return isset( $content[ $service_slug ][ $name ] ) ? $content[ $service_slug ][ $name ] : null;
}

/**
 * The post name a capability is stored under.
 *
 * Prefixed with the service because post names are unique per post type and
 * the same capability can belong to two services.
 *
 * @param string $service_slug Service slug.
 * @param string $name         Capability name.
 * @return string
 */
function invergis_capability_post_name( $service_slug, $name ) {
	return $service_slug . '-' . sanitize_title( $name );
}

/**
 * Where a capability links to: its own page when it has one, the anchor on the
 * service page when it does not.
 *
 * Nothing has to be kept in step by hand — a capability with no detail written
 * for it keeps the behaviour it had before these pages existed.
 *
 * @param array  $service Normalized service record.
 * @param string $name    Capability name.
 * @return string
 */
function invergis_capability_url( $service, $name ) {
	$post = invergis_capability_post( $service['slug'], $name );

	if ( $post ) {
		return (string) get_permalink( $post );
	}

	return $service['url'] . '#cap-' . sanitize_title( $name );
}

/**
 * The published capability post for one service and name, if there is one.
 *
 * @param string $service_slug Service slug.
 * @param string $name         Capability name.
 * @return WP_Post|null
 */
function invergis_capability_post( $service_slug, $name ) {
	static $cache = array();

	$key = $service_slug . '|' . $name;

	if ( isset( $cache[ $key ] ) ) {
		return $cache[ $key ];
	}

	$found = get_posts(
		array(
			'post_type'        => 'capability',
			'name'             => invergis_capability_post_name( $service_slug, $name ),
			'post_status'      => 'publish',
			'posts_per_page'   => 1,
			'suppress_filters' => false,
		)
	);

	$cache[ $key ] = $found ? $found[0] : null;

	return $cache[ $key ];
}

/**
 * The service a capability page belongs to, as a normalized record.
 *
 * @param int $post_id Capability post ID.
 * @return array|null
 */
function invergis_capability_service( $post_id ) {
	$slug = get_post_meta( $post_id, '_invergis_service', true );

	return $slug ? invergis_get_record( $slug, 'service' ) : null;
}

/**
 * The other capabilities of the same service, for the "more from" list.
 *
 * @param int $post_id Capability post ID.
 * @param int $limit   How many to return.
 * @return array<int,array{label:string,url:string}>
 */
function invergis_capability_siblings( $post_id, $limit = 6 ) {
	$service = invergis_capability_service( $post_id );

	if ( ! $service ) {
		return array();
	}

	$self     = get_post_meta( $post_id, '_invergis_cap_name', true );
	$siblings = array();

	foreach ( $service['capabilities'] as $name ) {
		if ( $name === $self ) {
			continue;
		}

		$siblings[] = array(
			'label' => $name,
			'url'   => invergis_capability_url( $service, $name ),
		);

		if ( count( $siblings ) >= $limit ) {
			break;
		}
	}

	return $siblings;
}

/**
 * Cloud Transformation & Infrastructure.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_cloud() {
	return array(
		'Cloud Strategy' => array(
			'summary'  => __( 'Decide what moves, what stays, and what it will actually cost.', 'invergis' ),
			'overview' => __( 'Cloud is not cheaper by default — it is cheaper when the workloads that belong there move and the ones that do not stay put. We assess the estate application by application, model the run cost honestly including the licensing and egress people forget, and produce a migration sequence that starts with the workloads where the case is clearest.', 'invergis' ),
			'includes' => array(
				__( 'Application-by-application disposition: move, modernize, retain or retire', 'invergis' ),
				__( 'A total cost model including licensing, egress and support', 'invergis' ),
				__( 'Landing zone design: accounts, networking, identity and guardrails', 'invergis' ),
				__( 'A migration sequence ordered by risk and by benefit', 'invergis' ),
				__( 'The operating model change cloud requires, named up front', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A migration plan with a defensible number against it', 'invergis' ),
				__( 'Clarity on what should not move, and why', 'invergis' ),
				__( 'A landing zone ready to receive the first workload', 'invergis' ),
			),
		),
		'Cloud Migration' => array(
			'summary'  => __( 'Move workloads without a weekend of held breath.', 'invergis' ),
			'overview' => __( 'Migration risk concentrates in the data and the cutover. We rehearse both: the move runs end to end against production-shaped data before it runs for real, reconciliation proves nothing was lost, and the way back is tested rather than assumed. Applications move in waves so that lessons from the first improve the rest.', 'invergis' ),
			'includes' => array(
				__( 'Dependency mapping, so nothing moves without what it talks to', 'invergis' ),
				__( 'Wave planning by dependency and by business risk', 'invergis' ),
				__( 'Rehearsed migrations with data reconciliation at each one', 'invergis' ),
				__( 'Cutover run-books, with a tested route back', 'invergis' ),
				__( 'Post-move validation against the performance the business had before', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Workloads running in cloud, with the old ones decommissioned', 'invergis' ),
				__( 'Cutovers that happen inside their window', 'invergis' ),
				__( 'Performance and cost measured after the move, not promised before it', 'invergis' ),
			),
		),
		'Cloud Modernization' => array(
			'summary'  => __( 'Go past lift-and-shift to the architecture cloud actually rewards.', 'invergis' ),
			'overview' => __( 'A workload moved as-is gets cloud\'s bills without cloud\'s benefits. Modernization is the second step: managed services in place of self-run components, elasticity where demand genuinely varies, and the resilience patterns that let you stop paying for idle standby. We do it after the move rather than during it, so one risk is taken at a time.', 'invergis' ),
			'includes' => array(
				__( 'Replacing self-managed components with managed equivalents', 'invergis' ),
				__( 'Containerisation and orchestration where it earns its complexity', 'invergis' ),
				__( 'Autoscaling tied to the demand signal that actually drives load', 'invergis' ),
				__( 'Resilience patterns that remove idle standby capacity', 'invergis' ),
				__( 'Storage and data tiering against how the data is really used', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A lower bill at the same or better service level', 'invergis' ),
				__( 'Less infrastructure for your team to keep alive', 'invergis' ),
				__( 'Capacity that follows demand instead of peak', 'invergis' ),
			),
		),
		'AWS' => array(
			'summary'  => __( 'Build and run on AWS, with the account structure and guardrails first.', 'invergis' ),
			'overview' => __( 'Most AWS trouble is organisational before it is technical: accounts that grew without a plan, permissions nobody will tighten, costs nobody can attribute. We set up the landing zone properly — organisations, control tower, networking, identity — and then build on it, so growth does not become the next clean-up project.', 'invergis' ),
			'includes' => array(
				__( 'Multi-account structure with Organizations and Control Tower', 'invergis' ),
				__( 'Networking: VPC design, Transit Gateway, private connectivity', 'invergis' ),
				__( 'IAM and permission boundaries that survive the team growing', 'invergis' ),
				__( 'Compute and data services chosen against the workload, not the trend', 'invergis' ),
				__( 'Cost allocation tagging enforced from the start', 'invergis' ),
			),
			'outcomes' => array(
				__( 'An account structure that scales without re-platforming', 'invergis' ),
				__( 'Spend attributable to the team that caused it', 'invergis' ),
				__( 'Security posture that passes review rather than surprises it', 'invergis' ),
			),
		),
		'Microsoft Azure' => array(
			'summary'  => __( 'Azure built around the identity and governance you already run.', 'invergis' ),
			'overview' => __( 'Azure rarely arrives on a clean slate — there is already Entra ID, already licensing, already a hybrid estate. We build with that rather than around it: subscription and management group design that reflects how the business is actually organised, policy that enforces the rules instead of documenting them, and hybrid connectivity that is a design rather than an accident.', 'invergis' ),
			'includes' => array(
				__( 'Management group, subscription and resource group design', 'invergis' ),
				__( 'Entra ID integration, conditional access and privileged access', 'invergis' ),
				__( 'Azure Policy and Blueprints enforcing standards automatically', 'invergis' ),
				__( 'Hybrid connectivity: ExpressRoute, VPN and DNS that resolves both ways', 'invergis' ),
				__( 'Licensing and reservation strategy against actual usage', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Governance enforced by the platform, not by review meetings', 'invergis' ),
				__( 'One identity model across on-premises and cloud', 'invergis' ),
				__( 'Commitments sized to consumption you have measured', 'invergis' ),
			),
		),
		'Google Cloud' => array(
			'summary'  => __( 'GCP where the data and analytics work is the point.', 'invergis' ),
			'overview' => __( 'Organisations usually come to Google Cloud for the data platform, and then need the rest of the estate to work alongside it. We build both: BigQuery and the analytics stack done properly, and the project, networking and identity structure that keeps it governed as more teams start using it.', 'invergis' ),
			'includes' => array(
				__( 'Organisation, folder and project structure with policy inheritance', 'invergis' ),
				__( 'BigQuery design: partitioning, clustering and slot management', 'invergis' ),
				__( 'VPC, Shared VPC and private service connectivity', 'invergis' ),
				__( 'GKE and Cloud Run where each suits the workload', 'invergis' ),
				__( 'IAM designed around groups rather than individuals', 'invergis' ),
			),
			'outcomes' => array(
				__( 'An analytics platform that stays fast as data grows', 'invergis' ),
				__( 'Query cost that is visible and controllable', 'invergis' ),
				__( 'Projects that can be handed to teams without losing governance', 'invergis' ),
			),
		),
		'DevOps' => array(
			'summary'  => __( 'Make shipping routine: pipelines, environments and the culture around them.', 'invergis' ),
			'overview' => __( 'DevOps is not a tool purchase. The measurable part is lead time, deployment frequency, change failure rate and time to restore — and those improve when the path to production is automated, environments are reproducible, and the people who build a service also run it. We work on all three rather than installing a pipeline and leaving.', 'invergis' ),
			'includes' => array(
				__( 'CI/CD pipelines with quality gates that actually block', 'invergis' ),
				__( 'Environments created from code, identical from dev to production', 'invergis' ),
				__( 'Trunk-based branching and the review practice that makes it work', 'invergis' ),
				__( 'Progressive delivery: feature flags, canaries, automated rollback', 'invergis' ),
				__( 'The four delivery metrics, instrumented and visible', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Deployments that are unremarkable rather than events', 'invergis' ),
				__( 'Failures caught before production, and recovered from fast when not', 'invergis' ),
				__( 'A team that can release without waiting for another team', 'invergis' ),
			),
		),
		'Infrastructure Automation' => array(
			'summary'  => __( 'Infrastructure defined in code, so it is repeatable and reviewable.', 'invergis' ),
			'overview' => __( 'Hand-built infrastructure drifts, and drift is where outages come from. Everything is defined as code, changed through review, and applied by a pipeline rather than by a person with console access. Rebuilding an environment becomes a command rather than a memory exercise.', 'invergis' ),
			'includes' => array(
				__( 'Terraform or equivalent, with modules the whole estate shares', 'invergis' ),
				__( 'State management and locking that survives a team, not just a person', 'invergis' ),
				__( 'Configuration management for what lives above the infrastructure', 'invergis' ),
				__( 'Policy as code, so non-compliant changes fail in the pipeline', 'invergis' ),
				__( 'Drift detection, reported rather than discovered', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Environments that can be rebuilt from scratch, verifiably', 'invergis' ),
				__( 'Infrastructure changes reviewed like any other change', 'invergis' ),
				__( 'No configuration that exists only in one person\'s console history', 'invergis' ),
			),
		),
		'Cloud Management' => array(
			'summary'  => __( 'Run the cloud estate day to day, against agreed service levels.', 'invergis' ),
			'overview' => __( 'Once the platform is live somebody has to patch it, watch it, answer for it at 3am and keep the bill honest. We take that on with service levels written down and reported against, and with the run-books and access that make the arrangement reversible — you are never locked in by ignorance of your own estate.', 'invergis' ),
			'includes' => array(
				__( 'Patching, backup and recovery, tested rather than configured', 'invergis' ),
				__( 'Monitoring and alerting tuned so alerts mean something', 'invergis' ),
				__( 'Incident response with named severities and response times', 'invergis' ),
				__( 'Change management proportionate to risk', 'invergis' ),
				__( 'Monthly reporting on availability, incidents and spend', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Availability reported against a number you agreed', 'invergis' ),
				__( 'Your engineers working on product rather than on upkeep', 'invergis' ),
				__( 'Run-books good enough to take the work back in-house', 'invergis' ),
			),
		),
		'Infrastructure Monitoring' => array(
			'summary'  => __( 'Know something is wrong before your customers tell you.', 'invergis' ),
			'overview' => __( 'Monitoring that pages on every anomaly trains people to ignore it. We instrument for the signals that correspond to customer pain, set thresholds against what the service actually promises, and make dashboards that answer a question rather than display everything available. Alert volume going down is a success, not a gap.', 'invergis' ),
			'includes' => array(
				__( 'Metrics, logs and traces collected in one place and correlated', 'invergis' ),
				__( 'Service level objectives, with alerting driven by error budgets', 'invergis' ),
				__( 'Dashboards built per audience rather than one for everyone', 'invergis' ),
				__( 'Synthetic checks on the journeys that matter commercially', 'invergis' ),
				__( 'Alert routing and escalation that reaches someone awake', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Problems found by monitoring rather than by customers', 'invergis' ),
				__( 'Fewer alerts, each of them worth acting on', 'invergis' ),
				__( 'Root cause reachable in minutes rather than hours', 'invergis' ),
			),
		),
		'Cloud Optimization' => array(
			'summary'  => __( 'Take cost out without taking performance with it.', 'invergis' ),
			'overview' => __( 'Cloud bills grow through a hundred small decisions nobody revisits. Optimisation is a cycle rather than a project: find what is oversized, idle or forgotten, right-size against measured usage rather than guesses, commit where usage is genuinely stable, and put the accountability where the spending decision is made.', 'invergis' ),
			'includes' => array(
				__( 'Cost attribution by team, product and environment', 'invergis' ),
				__( 'Right-sizing from observed utilisation, not from nominal specification', 'invergis' ),
				__( 'Reserved and committed use, sized to a baseline you have measured', 'invergis' ),
				__( 'Removal of idle, orphaned and forgotten resources', 'invergis' ),
				__( 'Storage lifecycle policies matched to how data is actually read', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A lower bill with service levels held', 'invergis' ),
				__( 'Spend that teams can see and therefore control', 'invergis' ),
				__( 'A repeatable review, not a one-off cut', 'invergis' ),
			),
		),
	);
}

/**
 * Data & Analytics.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_data_analytics() {
	return array(
		'Data Strategy' => array(
			'summary'  => __( 'Decide which decisions need better data before buying a platform.', 'invergis' ),
			'overview' => __( 'Data programmes go wrong when the platform is chosen before the questions are. We start from the decisions the business wants to make differently, work back to the data those decisions need, and only then choose architecture. That order keeps the programme small enough to deliver and clear enough to justify.', 'invergis' ),
			'includes' => array(
				__( 'The decisions the business wants to improve, named and prioritised', 'invergis' ),
				__( 'A source inventory with an honest read on quality and ownership', 'invergis' ),
				__( 'Target architecture sized to the volume you actually have', 'invergis' ),
				__( 'An operating model: who owns data, who can change it, who answers for it', 'invergis' ),
				__( 'A roadmap where each phase delivers a usable answer', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A plan tied to decisions rather than to technology', 'invergis' ),
				__( 'Clear ownership before the first pipeline is built', 'invergis' ),
				__( 'A first phase that pays for itself', 'invergis' ),
			),
		),
		'Data Engineering' => array(
			'summary'  => __( 'Pipelines that run on time and tell you when they do not.', 'invergis' ),
			'overview' => __( 'Analytics is only as trustworthy as the pipelines beneath it. We build ingestion and transformation that is idempotent, testable and observable — so a re-run is safe, a schema change is caught in CI rather than in a dashboard, and a late or partial load is reported instead of silently producing wrong numbers.', 'invergis' ),
			'includes' => array(
				__( 'Batch and streaming ingestion from the sources that matter', 'invergis' ),
				__( 'Transformation as version-controlled, tested code', 'invergis' ),
				__( 'Idempotent, re-runnable jobs with backfill built in', 'invergis' ),
				__( 'Data quality tests that fail the pipeline rather than warn', 'invergis' ),
				__( 'Lineage, so a number can be traced back to its source', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Data that lands on schedule, with failures visible', 'invergis' ),
				__( 'Schema changes caught before they reach a report', 'invergis' ),
				__( 'A pipeline any engineer can change, not only its author', 'invergis' ),
			),
		),
		'Data Warehousing' => array(
			'summary'  => __( 'One modelled place the numbers come from.', 'invergis' ),
			'overview' => __( 'When every team builds its own extract, every team gets a different answer. A warehouse is the agreement: shared definitions, modelled once, with the transformation logic in one reviewable place. We build it on the platform that fits your volume and skills, and model it so the business can recognise its own concepts in it.', 'invergis' ),
			'includes' => array(
				__( 'Dimensional or lakehouse modelling, chosen against your use', 'invergis' ),
				__( 'Slowly changing dimensions handled deliberately, not by accident', 'invergis' ),
				__( 'Performance design: partitioning, clustering, incremental builds', 'invergis' ),
				__( 'A semantic layer so metrics mean the same thing everywhere', 'invergis' ),
				__( 'Historical load and reconciliation against the systems of record', 'invergis' ),
			),
			'outcomes' => array(
				__( 'One number per metric, across every report that uses it', 'invergis' ),
				__( 'Query performance that holds as volume grows', 'invergis' ),
				__( 'A model the business recognises its own language in', 'invergis' ),
			),
		),
		'Business Intelligence' => array(
			'summary'  => __( 'Reporting people actually open, on definitions they trust.', 'invergis' ),
			'overview' => __( 'A BI tool does not fail technically — it fails by being ignored. We build for the decisions each audience makes: fewer dashboards, each answering something specific, with metric definitions governed centrally so two teams cannot quietly disagree about revenue. Adoption is part of the work, not something hoped for afterwards.', 'invergis' ),
			'includes' => array(
				__( 'Metric definitions agreed and governed in one place', 'invergis' ),
				__( 'Dashboards designed per audience and per decision', 'invergis' ),
				__( 'Row-level security so one dataset serves many audiences safely', 'invergis' ),
				__( 'Self-service models business users can extend without breaking', 'invergis' ),
				__( 'Enablement, so the tool is used after we leave', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Reports that get opened, measurably', 'invergis' ),
				__( 'Arguments about the data replaced by arguments about the decision', 'invergis' ),
				__( 'Analysts building their own answers instead of raising tickets', 'invergis' ),
			),
		),
		'Data Visualization' => array(
			'summary'  => __( 'Charts that answer the question rather than display the data.', 'invergis' ),
			'overview' => __( 'Most dashboards show everything available and therefore say nothing. We design each view around the decision it supports: the right chart for the comparison being made, colour used to mean something, and enough context on the page that a number can be judged rather than just read.', 'invergis' ),
			'includes' => array(
				__( 'Chart selection driven by the comparison, not by novelty', 'invergis' ),
				__( 'A consistent visual system across every report', 'invergis' ),
				__( 'Accessible colour and labelling, checked rather than assumed', 'invergis' ),
				__( 'Context on the page: targets, history, what "good" is', 'invergis' ),
				__( 'Interaction that drills toward causes rather than just filtering', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Views that can be read correctly in seconds', 'invergis' ),
				__( 'Fewer dashboards, each of them used', 'invergis' ),
				__( 'Reporting that is legible to everyone it is meant for', 'invergis' ),
			),
		),
		'Predictive Analytics' => array(
			'summary'  => __( 'Forecasts with their error stated, aimed at a decision.', 'invergis' ),
			'overview' => __( 'A prediction is only useful if someone will act on it and its accuracy is known. We start from the action — what changes if the number is high or low — then build the simplest model that beats the current baseline, state its error honestly, and put it where the decision is made rather than in a report nobody reads.', 'invergis' ),
			'includes' => array(
				__( 'The decision and the current baseline, established first', 'invergis' ),
				__( 'Feature engineering from data you will still have at prediction time', 'invergis' ),
				__( 'Model selection favouring the explainable where it competes', 'invergis' ),
				__( 'Backtesting on held-out periods, not on the training window', 'invergis' ),
				__( 'Deployment into the workflow, with drift monitoring after', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A forecast measurably better than what you use today', 'invergis' ),
				__( 'Error you can plan around because it is quantified', 'invergis' ),
				__( 'Predictions where the decision happens, not in a separate tool', 'invergis' ),
			),
		),
		'Data Governance' => array(
			'summary'  => __( 'Rules that are enforced by the platform rather than by policy documents.', 'invergis' ),
			'overview' => __( 'Governance fails when it is a document and succeeds when it is a control. We put ownership, classification, access and retention into the platform so the right behaviour is the easy one — and so an audit is a query rather than a project. The aim is to make data usable safely, not to make it hard to reach.', 'invergis' ),
			'includes' => array(
				__( 'A catalogue with owners and definitions, kept current automatically', 'invergis' ),
				__( 'Classification of sensitive data, with access following the class', 'invergis' ),
				__( 'Retention and deletion implemented rather than documented', 'invergis' ),
				__( 'Lineage sufficient to answer where a number came from', 'invergis' ),
				__( 'Access request and review workflows people will actually follow', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Audit questions answerable from the platform', 'invergis' ),
				__( 'Sensitive data reachable only by those who should reach it', 'invergis' ),
				__( 'Governance that speeds analysts up rather than blocking them', 'invergis' ),
			),
		),
		'Reporting' => array(
			'summary'  => __( 'Regulatory, financial and operational reporting that runs itself.', 'invergis' ),
			'overview' => __( 'Recurring reports assembled by hand consume a week a month and introduce errors at every copy-paste. We automate production end to end, with the reconciliation that lets finance sign off and the audit trail that lets a regulator check — so the period close stops being an event.', 'invergis' ),
			'includes' => array(
				__( 'Automated production on the schedule the report is due', 'invergis' ),
				__( 'Reconciliation against the system of record, built into the run', 'invergis' ),
				__( 'Versioning and audit trail, so a past report can be reproduced', 'invergis' ),
				__( 'Approval workflow before anything is distributed', 'invergis' ),
				__( 'Distribution in the formats recipients actually need', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Days of manual assembly returned each period', 'invergis' ),
				__( 'Figures that reconcile the first time', 'invergis' ),
				__( 'A reproducible answer when someone queries last quarter', 'invergis' ),
			),
		),
		'Big Data' => array(
			'summary'  => __( 'Processing at a volume where the usual approaches stop working.', 'invergis' ),
			'overview' => __( 'At a certain scale the architecture has to change rather than the hardware. We design for the volume and latency you genuinely have — distributed processing where it is warranted, storage formats and partitioning that keep scans affordable, and a cost model that does not surprise you at month end.', 'invergis' ),
			'includes' => array(
				__( 'Distributed processing with Spark or its equivalent, sized to the job', 'invergis' ),
				__( 'Storage formats and partitioning chosen against real query patterns', 'invergis' ),
				__( 'Streaming where latency requires it, batch where it does not', 'invergis' ),
				__( 'Cost controls on compute that can otherwise scale without limit', 'invergis' ),
				__( 'Job tuning against measurement rather than against folklore', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Processing that completes inside its window at full volume', 'invergis' ),
				__( 'Cost per job that is known and controlled', 'invergis' ),
				__( 'Headroom for the volume you expect next year', 'invergis' ),
			),
		),
		'Machine Learning Analytics' => array(
			'summary'  => __( 'Models in production, monitored, with a way to retrain.', 'invergis' ),
			'overview' => __( 'The gap between a model that works in a notebook and one that works in production is where most value is lost. We close it: reproducible training, the same feature logic at training and serving time, deployment that can be rolled back, and monitoring for the drift that silently degrades accuracy months later.', 'invergis' ),
			'includes' => array(
				__( 'Reproducible training pipelines with versioned data and code', 'invergis' ),
				__( 'A feature store, so training and serving cannot diverge', 'invergis' ),
				__( 'Deployment with shadow running and staged rollout', 'invergis' ),
				__( 'Monitoring for data drift, prediction drift and accuracy decay', 'invergis' ),
				__( 'A retraining path that does not need its original author', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Models serving real traffic rather than sitting in notebooks', 'invergis' ),
				__( 'Degradation noticed by monitoring, not by a business complaint', 'invergis' ),
				__( 'Retraining that is routine rather than a rebuild', 'invergis' ),
			),
		),
	);
}

/**
 * Artificial Intelligence & Generative AI.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_artificial_intelligence() {
	return array(
		'AI Strategy & Consulting' => array(
			'summary'  => __( 'Work out where AI pays, and where it is an expensive distraction.', 'invergis' ),
			'overview' => __( 'The useful question is not "where could we use AI" but "which of our processes are expensive, repetitive and tolerant of an occasional wrong answer". We assess candidates against value, data readiness and risk, and say plainly which ones are not worth doing — that list is usually the more valuable half of the work.', 'invergis' ),
			'includes' => array(
				__( 'Use-case discovery scored on value, feasibility and risk', 'invergis' ),
				__( 'A data readiness assessment per candidate, not in general', 'invergis' ),
				__( 'Build, buy or fine-tune, decided case by case', 'invergis' ),
				__( 'Governance: acceptable use, human review, where a model must not decide', 'invergis' ),
				__( 'A sequenced roadmap starting with something provable', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A ranked list with the weak candidates named as such', 'invergis' ),
				__( 'A first use case chosen because it can be measured', 'invergis' ),
				__( 'Governance agreed before the first model reaches a customer', 'invergis' ),
			),
		),
		'Generative AI' => array(
			'summary'  => __( 'Generative features that are evaluated, not just demonstrated.', 'invergis' ),
			'overview' => __( 'A generative prototype takes a week; a generative feature you can defend takes longer, and the difference is evaluation. We build with a test set from day one, measure quality against it on every change, and design the guardrails — retrieval grounding, output validation, human review where the stakes require it — before the feature goes near a customer.', 'invergis' ),
			'includes' => array(
				__( 'An evaluation set and scoring built before the feature is', 'invergis' ),
				__( 'Retrieval grounding against your own content, to cut invention', 'invergis' ),
				__( 'Prompt and context engineering, versioned like any other code', 'invergis' ),
				__( 'Output validation and refusal paths for the cases that need them', 'invergis' ),
				__( 'Cost and latency budgets set and measured per request', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Quality you can quote a number for', 'invergis' ),
				__( 'Regressions caught by evaluation before release', 'invergis' ),
				__( 'A per-request cost that is known before launch', 'invergis' ),
			),
		),
		'Large Language Models' => array(
			'summary'  => __( 'Choose, ground and run the model behind the feature.', 'invergis' ),
			'overview' => __( 'Model choice is an engineering decision with cost, latency, privacy and quality on the table, and it changes as the market does. We benchmark candidates on your actual task rather than on public leaderboards, build so the model can be swapped without rewriting the feature, and keep data residency requirements in the design rather than in a caveat.', 'invergis' ),
			'includes' => array(
				__( 'Benchmarking candidate models on your task and your data', 'invergis' ),
				__( 'Retrieval architecture: chunking, embedding and re-ranking', 'invergis' ),
				__( 'Fine-tuning only where prompting demonstrably cannot get there', 'invergis' ),
				__( 'An abstraction that makes swapping models a configuration change', 'invergis' ),
				__( 'Privacy and residency handled in the architecture', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A model chosen on evidence from your own workload', 'invergis' ),
				__( 'Freedom to change provider without a rewrite', 'invergis' ),
				__( 'Answers grounded in your content rather than invented', 'invergis' ),
			),
		),
		'Machine Learning' => array(
			'summary'  => __( 'Classical models, which are still the right answer more often than not.', 'invergis' ),
			'overview' => __( 'For most prediction and classification problems a gradient-boosted tree beats a neural network on accuracy, cost and explainability at once. We pick the technique the problem calls for, keep the pipeline reproducible, and stay able to explain a prediction — which matters when someone is refused credit or flagged for review.', 'invergis' ),
			'includes' => array(
				__( 'Framing the problem and establishing the baseline to beat', 'invergis' ),
				__( 'Feature engineering and leakage checks that are taken seriously', 'invergis' ),
				__( 'Model selection favouring explainability where accuracy is comparable', 'invergis' ),
				__( 'Validation designed against the way the model will really be used', 'invergis' ),
				__( 'Fairness testing where decisions affect people', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Accuracy measured against the baseline, not in the abstract', 'invergis' ),
				__( 'Predictions that can be explained to the person affected', 'invergis' ),
				__( 'A pipeline that reproduces its own results', 'invergis' ),
			),
		),
		'Natural Language Processing' => array(
			'summary'  => __( 'Turn documents, tickets and conversations into structured data.', 'invergis' ),
			'overview' => __( 'Most organisations hold more text than they can read: contracts, claims, support tickets, call notes. Extraction turns that into fields a system can use. The work is mostly in the unglamorous parts — the document variants, the edge cases, the confidence threshold below which a human should look.', 'invergis' ),
			'includes' => array(
				__( 'Extraction, classification and entity recognition for your documents', 'invergis' ),
				__( 'Handling of formats, scans and the variants nobody mentioned', 'invergis' ),
				__( 'Confidence scoring, with a threshold that routes to a human', 'invergis' ),
				__( 'Evaluation against a labelled set drawn from real traffic', 'invergis' ),
				__( 'Integration into the system that consumes the output', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Structured fields where there was unread text', 'invergis' ),
				__( 'Manual review concentrated on the genuinely uncertain cases', 'invergis' ),
				__( 'Accuracy per field, measured and reported', 'invergis' ),
			),
		),
		'AI Automation' => array(
			'summary'  => __( 'Automate the judgement-shaped steps rules could not reach.', 'invergis' ),
			'overview' => __( 'Rule-based automation stops where judgement starts — classifying an unusual case, reading a non-standard document, deciding what a request is really about. AI can take those steps, but only with the handling around it: confidence thresholds, human escalation, and an audit trail of why something was decided.', 'invergis' ),
			'includes' => array(
				__( 'Identifying the judgement steps that block existing automation', 'invergis' ),
				__( 'Models placed at those steps, inside the existing workflow', 'invergis' ),
				__( 'Escalation to a person when confidence is below the threshold', 'invergis' ),
				__( 'An audit trail recording input, output and confidence', 'invergis' ),
				__( 'Feedback from human corrections back into evaluation', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Processes that now complete without a handoff', 'invergis' ),
				__( 'A clear, measured split between automated and reviewed', 'invergis' ),
				__( 'A record of every automated decision, for when it is questioned', 'invergis' ),
			),
		),
		'AI-Powered Applications' => array(
			'summary'  => __( 'Products with AI inside them, engineered like products.', 'invergis' ),
			'overview' => __( 'An AI feature inside a product has to behave like the rest of the product: predictable latency, sensible failure, costs that do not scale alarmingly with success. We build the whole application — interface, data, model integration — so the intelligent part is a component with a budget rather than an experiment bolted on.', 'invergis' ),
			'includes' => array(
				__( 'Product and interaction design for the uncertainty AI introduces', 'invergis' ),
				__( 'Streaming responses and graceful degradation when the model is slow', 'invergis' ),
				__( 'Caching and batching to keep per-request cost sane at volume', 'invergis' ),
				__( 'Fallback behaviour for when the model is unavailable', 'invergis' ),
				__( 'Usage telemetry, so you learn what people actually do with it', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A feature that holds up under real traffic', 'invergis' ),
				__( 'Unit economics that survive growth', 'invergis' ),
				__( 'Failure modes a user can understand and recover from', 'invergis' ),
			),
		),
		'Intelligent Assistants' => array(
			'summary'  => __( 'Assistants that resolve the request or hand over cleanly.', 'invergis' ),
			'overview' => __( 'The measure of an assistant is resolution, not conversation. We ground it in your own content so it answers from fact, give it the tools to actually complete a task rather than describe one, and design the handover so a person picks up with the full context instead of asking the customer to start again.', 'invergis' ),
			'includes' => array(
				__( 'Grounding in your documentation, policies and product data', 'invergis' ),
				__( 'Tool use, so the assistant can complete tasks rather than narrate them', 'invergis' ),
				__( 'Handover to a human carrying the conversation and its context', 'invergis' ),
				__( 'Refusal and escalation paths for what it must not attempt', 'invergis' ),
				__( 'Conversation analytics against resolution rather than volume', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A measurable share of requests resolved without a person', 'invergis' ),
				__( 'Handovers that do not make the customer repeat themselves', 'invergis' ),
				__( 'Answers traceable to the source they came from', 'invergis' ),
			),
		),
		'Predictive Analytics' => array(
			'summary'  => __( 'Models that anticipate demand, churn, failure or risk.', 'invergis' ),
			'overview' => __( 'Prediction earns its keep when it changes what someone does — stock ordered earlier, a customer called before they leave, a part replaced before it fails. We build backwards from that action, so the model produces its answer early enough and clearly enough to act on, with its uncertainty stated.', 'invergis' ),
			'includes' => array(
				__( 'The intervention and its lead time, agreed before modelling', 'invergis' ),
				__( 'Time-series and survival techniques where the problem fits them', 'invergis' ),
				__( 'Validation on out-of-time data, the way it will be used', 'invergis' ),
				__( 'Confidence intervals presented alongside every prediction', 'invergis' ),
				__( 'Delivery into the operational system, not into a report', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Predictions that arrive in time to act on', 'invergis' ),
				__( 'A measured improvement over the current way of deciding', 'invergis' ),
				__( 'Uncertainty that is visible rather than implied', 'invergis' ),
			),
		),
		'AI Integration' => array(
			'summary'  => __( 'Put AI inside the systems people already work in.', 'invergis' ),
			'overview' => __( 'An AI capability in a separate tool gets used for a fortnight. The value comes from having it where the work happens — in the CRM, the ticketing system, the ERP screen. That means integration, authentication, rate limits and a cost model that holds when everyone uses it rather than a pilot group.', 'invergis' ),
			'includes' => array(
				__( 'Integration into the systems of record people already use', 'invergis' ),
				__( 'Authentication and permission checks that respect existing roles', 'invergis' ),
				__( 'Rate limiting, retries and queueing for provider limits', 'invergis' ),
				__( 'Cost attribution per team or per function', 'invergis' ),
				__( 'Rollout in stages, with usage measured at each', 'invergis' ),
			),
			'outcomes' => array(
				__( 'AI available where the work is, not in a separate tab', 'invergis' ),
				__( 'Existing permissions honoured rather than bypassed', 'invergis' ),
				__( 'Adoption you can see in the numbers', 'invergis' ),
			),
		),
	);
}

/**
 * Digital Experience.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_digital_experience() {
	return array(
		'UX/UI Design' => array(
			'summary'  => __( 'Design from what people are trying to do, tested before it is built.', 'invergis' ),
			'overview' => __( 'Design goes wrong when it starts with screens. We start with the task — what someone came to do, what stops them, what they do instead — then prototype and test with real users before engineering commits. Finding a problem in a prototype costs an afternoon; finding it after launch costs a release.', 'invergis' ),
			'includes' => array(
				__( 'Research with the people who actually use the thing', 'invergis' ),
				__( 'Journey mapping that records where people currently give up', 'invergis' ),
				__( 'Prototypes tested before a line of production code is written', 'invergis' ),
				__( 'A design system, so the tenth screen costs less than the first', 'invergis' ),
				__( 'Accessibility designed in, and checked against WCAG', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Designs validated with users, not with opinions', 'invergis' ),
				__( 'A component library engineering can build directly from', 'invergis' ),
				__( 'Fewer changes discovered late, when they are expensive', 'invergis' ),
			),
		),
		'Web Applications' => array(
			'summary'  => __( 'Web software that stays fast and accessible under real conditions.', 'invergis' ),
			'overview' => __( 'A web application is judged on the worst connection it is used over, not the best. We build with performance and accessibility as requirements rather than a later pass, and with the boring engineering — tests, error handling, observability — that determines whether it is still maintainable in three years.', 'invergis' ),
			'includes' => array(
				__( 'Architecture chosen against the application, not against fashion', 'invergis' ),
				__( 'Performance budgets enforced in the build', 'invergis' ),
				__( 'WCAG 2.2 AA built in and tested, not retrofitted', 'invergis' ),
				__( 'Automated tests at the levels where they pay for themselves', 'invergis' ),
				__( 'Error tracking and real-user monitoring from day one', 'invergis' ),
			),
			'outcomes' => array(
				__( 'An application that performs on the devices customers actually hold', 'invergis' ),
				__( 'Accessibility that passes an audit', 'invergis' ),
				__( 'A codebase the next team can work in', 'invergis' ),
			),
		),
		'Mobile Applications' => array(
			'summary'  => __( 'iOS and Android built for the network and the battery, not the demo.', 'invergis' ),
			'overview' => __( 'Mobile punishes assumptions: connections drop, the app is backgrounded mid-task, storage is limited, battery is noticed. We decide native or cross-platform on the app\'s actual requirements rather than on preference, and design the offline and sync behaviour early, because it cannot be added later without a rewrite.', 'invergis' ),
			'includes' => array(
				__( 'Native or cross-platform chosen on requirements and team fit', 'invergis' ),
				__( 'Offline behaviour and conflict resolution designed up front', 'invergis' ),
				__( 'Battery and data use treated as budgets', 'invergis' ),
				__( 'Store release process, phased rollout and crash reporting', 'invergis' ),
				__( 'Device and OS support range agreed, then actually tested', 'invergis' ),
			),
			'outcomes' => array(
				__( 'An app that behaves when the network does not', 'invergis' ),
				__( 'Releases that pass review without drama', 'invergis' ),
				__( 'Crash-free rates you can see and defend', 'invergis' ),
			),
		),
		'Customer Experience' => array(
			'summary'  => __( 'Fix the journey across the systems, not one screen at a time.', 'invergis' ),
			'overview' => __( 'Customers experience the whole journey; organisations own it in pieces. The friction is usually at the seams — between the website and the call centre, the order and the delivery notification. We map the journey as the customer meets it, find where it breaks, and fix the handoffs rather than polishing the parts that already work.', 'invergis' ),
			'includes' => array(
				__( 'Journey mapping across channels and across system boundaries', 'invergis' ),
				__( 'Instrumentation to find where people abandon, and at what cost', 'invergis' ),
				__( 'Fixes at the handoffs, which is usually where the loss is', 'invergis' ),
				__( 'A consistent view of the customer across the systems involved', 'invergis' ),
				__( 'Feedback capture tied to the step it refers to', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Abandonment reduced at the points that cost most', 'invergis' ),
				__( 'A customer who is not asked the same thing twice', 'invergis' ),
				__( 'Experience measured continuously rather than surveyed annually', 'invergis' ),
			),
		),
		'Employee Experience' => array(
			'summary'  => __( 'Internal tools that stop wasting the time of the people using them.', 'invergis' ),
			'overview' => __( 'Internal software is where usability goes unfunded, and the cost is real: minutes lost per transaction, multiplied by everyone, every day. We treat staff as users — watch the work, cut the steps, and fix the tools people have built workarounds for, because those workarounds are the evidence.', 'invergis' ),
			'includes' => array(
				__( 'Observation of the work as it is actually done', 'invergis' ),
				__( 'Time-and-motion measurement, so improvement can be quantified', 'invergis' ),
				__( 'Consolidation of the screens and systems one task spans', 'invergis' ),
				__( 'A single sign-on and permission model across internal tools', 'invergis' ),
				__( 'Rollout with training, and a way to report what still hurts', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Measurably less time per transaction', 'invergis' ),
				__( 'Fewer spreadsheets holding the process together', 'invergis' ),
				__( 'Tools people stop working around', 'invergis' ),
			),
		),
		'Digital Commerce' => array(
			'summary'  => __( 'Storefronts that convert and hold up at peak.', 'invergis' ),
			'overview' => __( 'Commerce failures are expensive in both directions: a slow checkout loses orders every day, an outage at peak loses a year\'s margin in an afternoon. We build for conversion and for the worst trading hour of the year, and we load-test against that hour rather than against an average.', 'invergis' ),
			'includes' => array(
				__( 'Platform selection or integration against your catalogue and volume', 'invergis' ),
				__( 'Checkout optimisation informed by where people actually drop', 'invergis' ),
				__( 'Payments, tax and fraud handled properly for your markets', 'invergis' ),
				__( 'Inventory and order integration with the systems behind', 'invergis' ),
				__( 'Load testing against peak, not against typical', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Conversion improvement measured against a baseline', 'invergis' ),
				__( 'A store that stays up through the season it is judged on', 'invergis' ),
				__( 'Stock and orders that agree across systems', 'invergis' ),
			),
		),
		'Personalization' => array(
			'summary'  => __( 'Relevance that helps, without crossing into unsettling.', 'invergis' ),
			'overview' => __( 'Personalisation works when it saves someone effort and fails when it feels like surveillance. We start from useful signals — what someone is doing now, what they bought before — rather than from everything collectable, and we test each rule against revenue instead of assuming relevance is automatically good.', 'invergis' ),
			'includes' => array(
				__( 'A segmentation model built on behaviour, not on demography alone', 'invergis' ),
				__( 'Content and offer rules that are explainable to the customer', 'invergis' ),
				__( 'Testing infrastructure so every rule proves itself', 'invergis' ),
				__( 'Consent and preference handling that is honoured downstream', 'invergis' ),
				__( 'A privacy line agreed before the data is collected', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Lift measured per rule, with the losers turned off', 'invergis' ),
				__( 'Consent that actually governs what is used', 'invergis' ),
				__( 'Relevance customers read as helpful', 'invergis' ),
			),
		),
		'Experience Platforms' => array(
			'summary'  => __( 'CMS, DXP and CDP work that leaves editors self-sufficient.', 'invergis' ),
			'overview' => __( 'A content platform is a success when marketing stops raising tickets for copy changes. We model content properly so it can be reused rather than copy-pasted, build components editors can compose safely, and integrate the platform with the data and delivery systems around it.', 'invergis' ),
			'includes' => array(
				__( 'Content modelling for reuse across channels', 'invergis' ),
				__( 'Component libraries editors can assemble without breaking layouts', 'invergis' ),
				__( 'Workflow, approval and localisation where they are needed', 'invergis' ),
				__( 'Integration with analytics, search and delivery', 'invergis' ),
				__( 'Migration of existing content, with its structure improved on the way', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Editors publishing without engineering involvement', 'invergis' ),
				__( 'Content written once and used in several places', 'invergis' ),
				__( 'A platform that does not need us to keep running', 'invergis' ),
			),
		),
		'Omnichannel Experiences' => array(
			'summary'  => __( 'One conversation, whichever channel the customer uses next.', 'invergis' ),
			'overview' => __( 'Customers move between web, app, phone and store and expect the thread to continue. That requires shared identity, shared state and shared history — which is an integration problem far more than a front-end one. We do the integration first, because without it every channel stays its own island however good it looks.', 'invergis' ),
			'includes' => array(
				__( 'Identity resolution across the channels a customer actually uses', 'invergis' ),
				__( 'Shared state, so a basket or a case survives switching channel', 'invergis' ),
				__( 'Interaction history visible to whoever picks the customer up', 'invergis' ),
				__( 'Consistent business rules, pricing and availability across channels', 'invergis' ),
				__( 'Measurement that follows a journey rather than a session', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Journeys that continue rather than restart', 'invergis' ),
				__( 'Staff who can see what the customer already did', 'invergis' ),
				__( 'Channels that agree on price, stock and status', 'invergis' ),
			),
		),
	);
}

/**
 * Product Engineering.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_product_engineering() {
	return array(
		'Product Strategy' => array(
			'summary'  => __( 'Decide what to build next, and what to stop building.', 'invergis' ),
			'overview' => __( 'Roadmaps get long because nothing is ever removed. We work from evidence — what customers do, what they ask for, what the numbers say about each feature — to a shorter roadmap with reasons attached, including an explicit list of what is not being done and why.', 'invergis' ),
			'includes' => array(
				__( 'Customer and market research aimed at decisions, not at a deck', 'invergis' ),
				__( 'Feature-level usage analysis, including what nobody uses', 'invergis' ),
				__( 'Opportunity sizing and prioritisation with the trade-offs stated', 'invergis' ),
				__( 'A roadmap with the "not now" list written down', 'invergis' ),
				__( 'Success metrics agreed per initiative before it starts', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A roadmap with a reason behind each item', 'invergis' ),
				__( 'Agreement on what is being dropped', 'invergis' ),
				__( 'A way to tell afterwards whether each bet worked', 'invergis' ),
			),
		),
		'Product Development' => array(
			'summary'  => __( 'From idea to something customers use, in increments that ship.', 'invergis' ),
			'overview' => __( 'Building the whole thing before showing anyone is how products miss. We work in slices that are individually usable, put each in front of real users, and let what we learn change the next slice. The plan survives contact with customers because it is built to.', 'invergis' ),
			'includes' => array(
				__( 'Discovery that tests the riskiest assumption first', 'invergis' ),
				__( 'A thin end-to-end slice before any layer is built out', 'invergis' ),
				__( 'Fortnightly increments that are genuinely usable', 'invergis' ),
				__( 'Instrumentation from the first release, not added later', 'invergis' ),
				__( 'Regular review of what usage is actually saying', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Something in customers\' hands early enough to learn from', 'invergis' ),
				__( 'A backlog shaped by evidence rather than by opinion', 'invergis' ),
				__( 'Progress visible on your side throughout', 'invergis' ),
			),
		),
		'Software Engineering' => array(
			'summary'  => __( 'Engineers who leave the codebase better than they found it.', 'invergis' ),
			'overview' => __( 'The cost of software is mostly in changing it later. We write for the engineer who arrives in two years: tests that document behaviour, boundaries that hold, dependencies kept current, and review that catches design problems while they are still cheap to fix.', 'invergis' ),
			'includes' => array(
				__( 'Architecture and design review before significant work starts', 'invergis' ),
				__( 'Test coverage where it pays, not coverage for its own sake', 'invergis' ),
				__( 'Code review that engages with design, not only with style', 'invergis' ),
				__( 'Dependency and vulnerability management as routine work', 'invergis' ),
				__( 'Documentation aimed at the next engineer', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A codebase that is cheaper to change than it was', 'invergis' ),
				__( 'Defect rates that fall as the code grows', 'invergis' ),
				__( 'Knowledge spread across a team rather than held by one person', 'invergis' ),
			),
		),
		'Application Development' => array(
			'summary'  => __( 'Custom applications for the processes packages cannot fit.', 'invergis' ),
			'overview' => __( 'Build only what is genuinely yours. We are direct about when a package would do the job better and cheaper — and when the process really is a differentiator, we build it properly: integrated with what you already run, secure by design, and handed over with everything needed to keep it.', 'invergis' ),
			'includes' => array(
				__( 'A build-versus-buy assessment we will argue either side of', 'invergis' ),
				__( 'Integration with the systems of record already in place', 'invergis' ),
				__( 'Authentication, authorisation and audit designed in', 'invergis' ),
				__( 'Deployment automation from the first commit', 'invergis' ),
				__( 'Handover: documentation, run-books and knowledge transfer', 'invergis' ),
			),
			'outcomes' => array(
				__( 'An application that fits the process rather than bending it', 'invergis' ),
				__( 'No isolated system — it talks to what you already have', 'invergis' ),
				__( 'A team able to take it on', 'invergis' ),
			),
		),
		'Application Modernization' => array(
			'summary'  => __( 'Bring a product codebase back to something you can hire for.', 'invergis' ),
			'overview' => __( 'A product on an old stack gets slower to change and harder to staff every year. We modernize inside the product rather than pausing it: upgrade in steps that each ship, replace the parts that genuinely hold everything back, and keep shipping features while it happens.', 'invergis' ),
			'includes' => array(
				__( 'An assessment of what is actually slowing delivery down', 'invergis' ),
				__( 'Framework and language upgrades taken in shippable steps', 'invergis' ),
				__( 'Tests added around code before that code is changed', 'invergis' ),
				__( 'Incremental replacement of the components that warrant it', 'invergis' ),
				__( 'Feature delivery continuing in parallel', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A stack you can recruit for', 'invergis' ),
				__( 'Change lead time measurably shorter', 'invergis' ),
				__( 'No feature freeze while the work happens', 'invergis' ),
			),
		),
		'Quality Engineering' => array(
			'summary'  => __( 'Catch defects where they are cheap, not in production.', 'invergis' ),
			'overview' => __( 'Testing at the end finds problems at their most expensive. Quality engineering moves the checks earlier — into the pipeline, into review, into the design conversation — so that releasing stops being a risk event. Manual testing is reserved for what genuinely needs a person.', 'invergis' ),
			'includes' => array(
				__( 'A test strategy weighted toward fast, reliable lower-level tests', 'invergis' ),
				__( 'Automation in the pipeline, with flaky tests treated as defects', 'invergis' ),
				__( 'Performance and load testing against realistic scenarios', 'invergis' ),
				__( 'Security testing as part of the build, not a pre-launch scramble', 'invergis' ),
				__( 'Exploratory testing where human judgement actually adds something', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Defects caught before they reach a customer', 'invergis' ),
				__( 'Releases that do not require a war room', 'invergis' ),
				__( 'A test suite the team trusts enough to act on', 'invergis' ),
			),
		),
		'DevOps' => array(
			'summary'  => __( 'A path to production that a product team can own.', 'invergis' ),
			'overview' => __( 'For a product team, DevOps means being able to ship without depending on another team\'s queue. We build the pipeline, the environments and the observability, and we set them up so the team that writes the code also deploys and runs it — which is what actually changes how carefully it is written.', 'invergis' ),
			'includes' => array(
				__( 'Pipelines from commit to production with the gates that matter', 'invergis' ),
				__( 'Environments on demand, torn down when finished with', 'invergis' ),
				__( 'Release strategy: flags, canaries and a rollback that is tested', 'invergis' ),
				__( 'Observability owned by the team that owns the service', 'invergis' ),
				__( 'On-call practice that is sustainable rather than heroic', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A team that ships on its own schedule', 'invergis' ),
				__( 'Rollback measured in minutes', 'invergis' ),
				__( 'Production behaviour visible to the people who can fix it', 'invergis' ),
			),
		),
		'Product Maintenance' => array(
			'summary'  => __( 'Keep a live product healthy: fixes, upgrades and the debt that accrues.', 'invergis' ),
			'overview' => __( 'A shipped product still needs work — security patches, dependency upgrades, the defects real usage finds, and the technical debt that otherwise compounds until change stops. We run that steadily against agreed response times, so maintenance is a budget line rather than a periodic emergency.', 'invergis' ),
			'includes' => array(
				__( 'Defect triage and fixing against agreed response times', 'invergis' ),
				__( 'Security patching and dependency upgrades on a schedule', 'invergis' ),
				__( 'Technical debt worked down continuously, not in "cleanup sprints"', 'invergis' ),
				__( 'Small enhancements delivered alongside the maintenance', 'invergis' ),
				__( 'Reporting on health, incidents and what is accumulating', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A product that stays secure and supportable', 'invergis' ),
				__( 'Predictable maintenance cost instead of periodic crises', 'invergis' ),
				__( 'Debt that stays flat rather than compounding', 'invergis' ),
			),
		),
		'Product Scalability' => array(
			'summary'  => __( 'Make sure growth is an opportunity rather than an outage.', 'invergis' ),
			'overview' => __( 'Products fail at scale in specific, findable places — a query without an index, a queue with one consumer, a service that holds state it should not. We find those under load before your customers do, fix them in order of what will break first, and leave you able to re-run the test yourselves.', 'invergis' ),
			'includes' => array(
				__( 'Load testing at realistic multiples of current traffic', 'invergis' ),
				__( 'Bottleneck analysis across application, database and infrastructure', 'invergis' ),
				__( 'Query, index and caching work where the measurement points', 'invergis' ),
				__( 'Horizontal scaling and statelessness where it is warranted', 'invergis' ),
				__( 'Capacity planning against the growth you actually expect', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A known ceiling, and what has to change to raise it', 'invergis' ),
				__( 'Bottlenecks fixed before traffic finds them', 'invergis' ),
				__( 'A load test your team can run again', 'invergis' ),
			),
		),
	);
}

/**
 * ERP & CRM Services.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_erp_crm() {
	return array(
		'ERP Implementation' => array(
			'summary'  => __( 'Put in a system the business will actually use after go-live.', 'invergis' ),
			'overview' => __( 'ERP programmes fail on adoption and on data far more often than on software. We design the processes before configuring anything, keep customisation to what is genuinely differentiating, and start data cleansing early — because it always takes longer than the plan says and it decides whether people trust the system.', 'invergis' ),
			'includes' => array(
				__( 'Process design first, configuration second', 'invergis' ),
				__( 'Fit-gap analysis with a high bar for customising', 'invergis' ),
				__( 'Data cleansing and migration started early, with reconciliation', 'invergis' ),
				__( 'Integration with the systems that stay', 'invergis' ),
				__( 'Training and hypercare planned as part of the programme', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A go-live where the business keeps trading', 'invergis' ),
				__( 'Data people believe, from day one', 'invergis' ),
				__( 'Adoption measured rather than assumed', 'invergis' ),
			),
		),
		'ERP Modernization' => array(
			'summary'  => __( 'Move off a heavily customised, hard-to-upgrade instance.', 'invergis' ),
			'overview' => __( 'Years of customisation make an ERP impossible to upgrade and expensive to keep. We audit what each customisation is really for, retire what the standard product now does, and re-implement the rest cleanly — so upgrades become routine rather than a project every few years.', 'invergis' ),
			'includes' => array(
				__( 'An audit of every customisation against current standard functionality', 'invergis' ),
				__( 'Retirement of what is no longer needed or now built in', 'invergis' ),
				__( 'Re-implementation of the rest using supported extension points', 'invergis' ),
				__( 'Upgrade path planning and rehearsal', 'invergis' ),
				__( 'Regression testing built around your real processes', 'invergis' ),
			),
			'outcomes' => array(
				__( 'An instance that can take vendor updates', 'invergis' ),
				__( 'Lower licence and support cost from what has been retired', 'invergis' ),
				__( 'Upgrades that stop being programmes', 'invergis' ),
			),
		),
		'ERP Integration' => array(
			'summary'  => __( 'Connect the ERP to everything else, without a web of point-to-points.', 'invergis' ),
			'overview' => __( 'ERPs end up joined to everything, and the usual result is dozens of brittle direct connections nobody can map. We design the integration deliberately — clear ownership of each data flow, an interface layer that absorbs change, and error handling that surfaces a failed message instead of losing it.', 'invergis' ),
			'includes' => array(
				__( 'A map of the data flows and which system owns each record', 'invergis' ),
				__( 'An integration layer, so endpoints can change without a rebuild', 'invergis' ),
				__( 'Idempotent interfaces that are safe to replay', 'invergis' ),
				__( 'Error handling, dead-letter queues and alerting', 'invergis' ),
				__( 'Reconciliation reports that prove the systems still agree', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Systems that hold the same numbers', 'invergis' ),
				__( 'Failed messages visible and replayable, not lost', 'invergis' ),
				__( 'Integrations that survive an endpoint changing', 'invergis' ),
			),
		),
		'ERP Customization' => array(
			'summary'  => __( 'Extend the system where the business genuinely differs.', 'invergis' ),
			'overview' => __( 'Every customisation is a permanent cost. We apply a simple test: does this reflect something that actually distinguishes the business, or is it habit? What passes gets built on supported extension points and documented, so the next upgrade does not have to work around it.', 'invergis' ),
			'includes' => array(
				__( 'A challenge to each request before anything is built', 'invergis' ),
				__( 'Configuration preferred over code wherever it will do', 'invergis' ),
				__( 'Supported extension points only, so upgrades stay possible', 'invergis' ),
				__( 'Documentation of what was built and why', 'invergis' ),
				__( 'Regression tests covering each customisation', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Fewer customisations, each of them justified', 'invergis' ),
				__( 'Upgrade compatibility preserved', 'invergis' ),
				__( 'A record of why each exists, for whoever inherits it', 'invergis' ),
			),
		),
		'ERP Support' => array(
			'summary'  => __( 'Day-to-day support with the month-end peaks planned for.', 'invergis' ),
			'overview' => __( 'ERP support is seasonal: month-end, quarter-end and year-end are when it matters most and when demand spikes. We staff for those peaks rather than the average, work to agreed response times, and fix the recurring causes instead of closing the same ticket every month.', 'invergis' ),
			'includes' => array(
				__( 'Tiered support with response times tied to business impact', 'invergis' ),
				__( 'Cover sized for period-end rather than for a quiet Tuesday', 'invergis' ),
				__( 'Root-cause work on the tickets that keep coming back', 'invergis' ),
				__( 'Patch and release management with regression testing', 'invergis' ),
				__( 'Reporting on volumes, causes and what has been eliminated', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Period-end that completes on schedule', 'invergis' ),
				__( 'Repeat tickets falling rather than being processed faster', 'invergis' ),
				__( 'Support you can plan a budget around', 'invergis' ),
			),
		),
		'ERP Migration' => array(
			'summary'  => __( 'Move to a new platform or to cloud with the data proven.', 'invergis' ),
			'overview' => __( 'The risk in an ERP migration is concentrated in the data: balances that must reconcile to the penny, history that must remain auditable, and open transactions that have to land mid-flight. We rehearse the whole migration repeatedly against real data until reconciliation is clean before the real cutover.', 'invergis' ),
			'includes' => array(
				__( 'Data mapping and cleansing before any trial run', 'invergis' ),
				__( 'Repeated rehearsals against production-shaped data', 'invergis' ),
				__( 'Financial reconciliation signed off by finance, not by IT', 'invergis' ),
				__( 'Open-transaction handling across the cutover', 'invergis' ),
				__( 'A parallel-run or fallback plan that has been tested', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Balances that reconcile at cutover', 'invergis' ),
				__( 'History retained and auditable', 'invergis' ),
				__( 'A cutover that fits its window', 'invergis' ),
			),
		),
		'CRM Implementation' => array(
			'summary'  => __( 'A CRM salespeople use because it helps them, not because it is mandated.', 'invergis' ),
			'overview' => __( 'CRM programmes die of non-adoption. The cause is almost always that the system asks more of the user than it gives back. We design around the seller\'s day — fewer required fields, automatic capture where possible, useful information surfaced at the right moment — and let reporting follow from work people were going to do anyway.', 'invergis' ),
			'includes' => array(
				__( 'Sales process design before configuration', 'invergis' ),
				__( 'A ruthless cut of required fields to what is genuinely needed', 'invergis' ),
				__( 'Automatic capture from email, calendar and telephony', 'invergis' ),
				__( 'Pipeline and forecasting set up the way the business manages', 'invergis' ),
				__( 'Migration of accounts, contacts and history, deduplicated', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Adoption you can see in usage data', 'invergis' ),
				__( 'A pipeline that reflects reality', 'invergis' ),
				__( 'Reporting from the work, not from extra admin', 'invergis' ),
			),
		),
		'CRM Integration' => array(
			'summary'  => __( 'Join the CRM to marketing, service and the back office.', 'invergis' ),
			'overview' => __( 'A CRM in isolation shows half the customer. Joined to marketing, billing and support it shows what someone bought, what they were sent and what has gone wrong for them lately. We build those connections with clear record ownership, so the systems stop disagreeing about the same customer.', 'invergis' ),
			'includes' => array(
				__( 'Ownership agreed per record and per field', 'invergis' ),
				__( 'Marketing automation synchronised both ways', 'invergis' ),
				__( 'Service and support history visible on the customer record', 'invergis' ),
				__( 'Billing and order data surfaced where sellers need it', 'invergis' ),
				__( 'Deduplication and matching that runs continuously', 'invergis' ),
			),
			'outcomes' => array(
				__( 'One customer view rather than four partial ones', 'invergis' ),
				__( 'Systems that stop contradicting each other', 'invergis' ),
				__( 'Duplicates kept under control automatically', 'invergis' ),
			),
		),
		'CRM Customization' => array(
			'summary'  => __( 'Fit the CRM to how you actually sell.', 'invergis' ),
			'overview' => __( 'Standard CRM objects assume a standard sales motion. Where yours genuinely differs — long cycles, channel partners, regulated advice — the system has to reflect that or people will keep their real pipeline in a spreadsheet. We customise for those differences and resist it everywhere else.', 'invergis' ),
			'includes' => array(
				__( 'Objects and relationships that match how you really sell', 'invergis' ),
				__( 'Stage definitions with exit criteria people can apply', 'invergis' ),
				__( 'Automation of the admin that would otherwise fall on sellers', 'invergis' ),
				__( 'Permissions and territory rules that hold up', 'invergis' ),
				__( 'Mobile layouts for people who sell away from a desk', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A CRM that matches the actual sales motion', 'invergis' ),
				__( 'Stage data consistent enough to forecast from', 'invergis' ),
				__( 'No shadow pipeline in spreadsheets', 'invergis' ),
			),
		),
		'CRM Analytics' => array(
			'summary'  => __( 'Forecasts and pipeline analysis you can run a business on.', 'invergis' ),
			'overview' => __( 'Forecasting from stage percentages produces confident nonsense. We build analysis on what actually predicts closing in your data — deal age, activity, stage movement — and report conversion honestly by segment, so sales management is arguing about causes rather than about the numbers.', 'invergis' ),
			'includes' => array(
				__( 'Pipeline analysis by stage, age and velocity', 'invergis' ),
				__( 'Forecasting calibrated against your own closed history', 'invergis' ),
				__( 'Conversion and loss analysis by segment and by source', 'invergis' ),
				__( 'Activity metrics chosen so they cannot be gamed', 'invergis' ),
				__( 'Dashboards for reps, managers and the board, separately', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Forecast accuracy that can be measured against outcome', 'invergis' ),
				__( 'Visibility of where deals actually stall', 'invergis' ),
				__( 'One set of numbers in the sales meeting', 'invergis' ),
			),
		),
		'CRM Support' => array(
			'summary'  => __( 'Keep the CRM working as the sales organisation changes.', 'invergis' ),
			'overview' => __( 'Territories change, products launch, teams reorganise — and a CRM that is not maintained drifts out of line with the business within a year. We handle the ongoing administration, keep data quality from decaying, and support the users so that adoption holds rather than quietly eroding.', 'invergis' ),
			'includes' => array(
				__( 'User, role and territory administration as the org changes', 'invergis' ),
				__( 'Data quality monitoring, deduplication and enrichment', 'invergis' ),
				__( 'Release management across vendor updates', 'invergis' ),
				__( 'User support and refresher training for new joiners', 'invergis' ),
				__( 'Reporting on adoption and data quality trends', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A CRM that keeps pace with the organisation', 'invergis' ),
				__( 'Data quality that holds instead of decaying', 'invergis' ),
				__( 'Adoption maintained past the launch', 'invergis' ),
			),
		),
	);
}

/**
 * Managed IT Services.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_managed_it_services() {
	return array(
		'Infrastructure Management' => array(
			'summary'  => __( 'Keep servers, storage and networks patched, backed up and proven.', 'invergis' ),
			'overview' => __( 'Infrastructure management is judged on the day something fails. We work to agreed service levels, patch on a schedule rather than when something forces it, and test restores regularly — because a backup nobody has restored from is a hope, not a control.', 'invergis' ),
			'includes' => array(
				__( 'Patching on a schedule, with a maintenance window agreed', 'invergis' ),
				__( 'Backups with restores tested rather than assumed', 'invergis' ),
				__( 'Capacity monitoring, so growth is planned rather than discovered', 'invergis' ),
				__( 'Hardware and licence lifecycle tracking', 'invergis' ),
				__( 'Documentation kept current as part of the work', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Availability reported against the level you agreed', 'invergis' ),
				__( 'Restores that have actually been performed', 'invergis' ),
				__( 'No surprise end-of-support dates', 'invergis' ),
			),
		),
		'Application Support' => array(
			'summary'  => __( 'Keep business applications running, and fix why they break.', 'invergis' ),
			'overview' => __( 'Application support that only closes tickets processes the same failure forever. We resolve incidents against agreed times and then do the problem management — finding the underlying cause so the ticket stops recurring, which is the only way volume comes down.', 'invergis' ),
			'includes' => array(
				__( 'Incident response with severities tied to business impact', 'invergis' ),
				__( 'Problem management on anything that recurs', 'invergis' ),
				__( 'Release and patch testing before it reaches users', 'invergis' ),
				__( 'A knowledge base that grows from resolved tickets', 'invergis' ),
				__( 'Vendor escalation handled on your behalf', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Incidents resolved inside their target times', 'invergis' ),
				__( 'Repeat incidents eliminated rather than absorbed', 'invergis' ),
				__( 'A knowledge base your own team can use', 'invergis' ),
			),
		),
		'Cloud Management' => array(
			'summary'  => __( 'Run the cloud estate: cost, security and availability together.', 'invergis' ),
			'overview' => __( 'Cloud gives every team the ability to spend and to open things up. Managing it means keeping availability, security posture and cost in view at once, and reporting all three honestly — including the months where spend went the wrong way and why.', 'invergis' ),
			'includes' => array(
				__( 'Monitoring and incident response across the cloud estate', 'invergis' ),
				__( 'Security posture management with findings triaged, not listed', 'invergis' ),
				__( 'Cost monitoring with anomaly alerts before month end', 'invergis' ),
				__( 'Backup, DR and the recovery testing that makes them real', 'invergis' ),
				__( 'Monthly reporting on availability, security and spend', 'invergis' ),
			),
			'outcomes' => array(
				__( 'One report covering uptime, risk and cost', 'invergis' ),
				__( 'Cost surprises caught in week one, not at invoice', 'invergis' ),
				__( 'A recovery plan that has been exercised', 'invergis' ),
			),
		),
		'Network Management' => array(
			'summary'  => __( 'Connectivity that is monitored, documented and secured.', 'invergis' ),
			'overview' => __( 'Networks fail in ways that look like everything else failing. We keep the topology documented and the links monitored end to end, so an incident starts from evidence rather than from guesswork, and so a change can be made without a week of archaeology first.', 'invergis' ),
			'includes' => array(
				__( 'Topology documentation kept current, not drawn once', 'invergis' ),
				__( 'Link and device monitoring with path-level visibility', 'invergis' ),
				__( 'Firewall and segmentation rules reviewed rather than accumulated', 'invergis' ),
				__( 'Change control with configuration backups and rollback', 'invergis' ),
				__( 'Carrier and vendor management on your behalf', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Faults isolated quickly, with evidence', 'invergis' ),
				__( 'A rule base that shrinks instead of growing forever', 'invergis' ),
				__( 'Changes that can be reversed', 'invergis' ),
			),
		),
		'IT Monitoring' => array(
			'summary'  => __( 'One view across the estate, tuned so alerts still mean something.', 'invergis' ),
			'overview' => __( 'Monitoring spread across six tools means nobody has the whole picture during an incident. We consolidate the signals, tune thresholds against what actually indicates trouble, and correlate alerts so one underlying failure raises one incident rather than forty.', 'invergis' ),
			'includes' => array(
				__( 'Consolidated collection across infrastructure, applications and network', 'invergis' ),
				__( 'Threshold tuning against real behaviour, not vendor defaults', 'invergis' ),
				__( 'Correlation, so one cause produces one alert', 'invergis' ),
				__( 'Business-service views, not only technical ones', 'invergis' ),
				__( 'On-call routing and escalation that reaches someone', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Alert volume down, signal up', 'invergis' ),
				__( 'Incidents opened before users report them', 'invergis' ),
				__( 'One screen that shows whether the business is working', 'invergis' ),
			),
		),
		'Help Desk' => array(
			'summary'  => __( 'A first line that resolves, and knows when to escalate.', 'invergis' ),
			'overview' => __( 'A help desk measured only on speed pushes everything up the chain. We staff and equip the first line to actually resolve the common requests, track first-contact resolution as the primary measure, and use what comes in to remove the causes of the most frequent calls.', 'invergis' ),
			'includes' => array(
				__( 'Single point of contact across phone, email, chat and portal', 'invergis' ),
				__( 'Triage and prioritisation against business impact', 'invergis' ),
				__( 'First-line resolution targets, with the knowledge to meet them', 'invergis' ),
				__( 'Self-service and automation for the highest-volume requests', 'invergis' ),
				__( 'Satisfaction measurement per ticket', 'invergis' ),
			),
			'outcomes' => array(
				__( 'More resolved at first contact', 'invergis' ),
				__( 'Shorter waits for the people who need help', 'invergis' ),
				__( 'The most common requests handled without a ticket at all', 'invergis' ),
			),
		),
		'Security Operations' => array(
			'summary'  => __( 'Detection and response, with the findings actually worked.', 'invergis' ),
			'overview' => __( 'A security tool that produces a thousand findings nobody triages is worse than none, because it creates the appearance of control. We run detection with tuning and triage attached, respond against an agreed playbook, and report on what was closed rather than on what was detected.', 'invergis' ),
			'includes' => array(
				__( 'Log collection and detection tuned to cut false positives', 'invergis' ),
				__( 'Triage and investigation, with escalation criteria agreed', 'invergis' ),
				__( 'Incident response playbooks, rehearsed before they are needed', 'invergis' ),
				__( 'Vulnerability management prioritised by exploitability and exposure', 'invergis' ),
				__( 'Reporting on findings closed, not findings raised', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Real incidents seen among the noise', 'invergis' ),
				__( 'Response that follows a plan rather than improvising', 'invergis' ),
				__( 'Vulnerability backlog trending down', 'invergis' ),
			),
		),
		'IT Operations' => array(
			'summary'  => __( 'Run the operational disciplines that keep everything else steady.', 'invergis' ),
			'overview' => __( 'Change, incident, problem and configuration management sound bureaucratic and are the difference between an estate that degrades and one that does not. We run them proportionately — enough process to keep control, not so much that people route around it.', 'invergis' ),
			'includes' => array(
				__( 'Change management sized to the risk of the change', 'invergis' ),
				__( 'Incident and major incident process with clear roles', 'invergis' ),
				__( 'Problem management that closes causes, not tickets', 'invergis' ),
				__( 'Configuration and asset records kept accurate', 'invergis' ),
				__( 'Service reviews with the numbers rather than impressions', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Fewer changes that cause incidents', 'invergis' ),
				__( 'Major incidents run calmly, with defined roles', 'invergis' ),
				__( 'Asset records you can actually rely on', 'invergis' ),
			),
		),
		'24/7 Support' => array(
			'summary'  => __( 'Cover around the clock, with someone who can actually fix it.', 'invergis' ),
			'overview' => __( 'Out-of-hours cover is only worth the money if the person who answers can act. We staff follow-the-sun with real capability rather than a message-taking service, with escalation paths and run-books that let an engineer resolve at 3am instead of waiting for the day team.', 'invergis' ),
			'includes' => array(
				__( 'Follow-the-sun cover with genuine engineering capability', 'invergis' ),
				__( 'Response targets by severity, including overnight', 'invergis' ),
				__( 'Run-books written for the person who was not there yesterday', 'invergis' ),
				__( 'Escalation into your team defined, and used sparingly', 'invergis' ),
				__( 'Handover between shifts that carries context', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Overnight incidents resolved overnight', 'invergis' ),
				__( 'Your staff not carrying an unpaid pager', 'invergis' ),
				__( 'Response times met at 3am as well as 3pm', 'invergis' ),
			),
		),
		'Managed Infrastructure' => array(
			'summary'  => __( 'We take the estate on, end to end, against a service level.', 'invergis' ),
			'overview' => __( 'The full arrangement: we own running the infrastructure, you own the direction. It works when the boundaries are written down, the reporting is honest, and you keep the knowledge and access to take it back — which we build in deliberately, because an arrangement you cannot leave is one you cannot trust.', 'invergis' ),
			'includes' => array(
				__( 'A transition period with knowledge capture and documentation', 'invergis' ),
				__( 'Service levels with credits, and reporting against them', 'invergis' ),
				__( 'Full operational ownership: monitor, patch, respond, improve', 'invergis' ),
				__( 'Continuous improvement targets, not just steady state', 'invergis' ),
				__( 'Exit provisions and handover material kept current throughout', 'invergis' ),
			),
			'outcomes' => array(
				__( 'One accountable party for the estate running', 'invergis' ),
				__( 'Performance reported against agreed numbers', 'invergis' ),
				__( 'The ability to take it back in-house whenever you choose', 'invergis' ),
			),
		),
	);
}

/**
 * IT Consulting & Strategy.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_it_consulting() {
	return array(
		'IT Strategy' => array(
			'summary'  => __( 'A technology plan the business recognises as its own.', 'invergis' ),
			'overview' => __( 'An IT strategy that does not start from business objectives is a shopping list. We begin with what the organisation is trying to achieve over the next two or three years, establish honestly what the current estate can and cannot support, and set out what to change, in what order, at what cost.', 'invergis' ),
			'includes' => array(
				__( 'Business objectives translated into technology implications', 'invergis' ),
				__( 'A current-state assessment that is candid about capability', 'invergis' ),
				__( 'Target state described concretely enough to cost', 'invergis' ),
				__( 'Investment sequencing across the planning horizon', 'invergis' ),
				__( 'The organisational and skills changes the plan assumes', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A strategy the executive can read and challenge', 'invergis' ),
				__( 'Investment tied to business outcomes', 'invergis' ),
				__( 'An honest picture of the gap', 'invergis' ),
			),
		),
		'Technology Consulting' => array(
			'summary'  => __( 'Independent advice on specific decisions, with reasoning shown.', 'invergis' ),
			'overview' => __( 'Sometimes what is needed is not a programme but an answer: is this architecture sound, is this vendor claim credible, is this estimate realistic. We give a direct recommendation with the reasoning and the trade-offs written out, so you can disagree with the argument rather than just with the conclusion.', 'invergis' ),
			'includes' => array(
				__( 'The decision framed, with the options genuinely on the table', 'invergis' ),
				__( 'Evaluation against criteria agreed before the analysis', 'invergis' ),
				__( 'Technical due diligence on vendors, products or codebases', 'invergis' ),
				__( 'Risk assessment with mitigations, not just a register', 'invergis' ),
				__( 'A recommendation with the reasoning shown', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A decision you can defend to a board', 'invergis' ),
				__( 'Trade-offs made explicit rather than discovered later', 'invergis' ),
				__( 'An independent read, with no product to sell you', 'invergis' ),
			),
		),
		'Enterprise Architecture' => array(
			'summary'  => __( 'Architecture that is used because it is useful, not mandated.', 'invergis' ),
			'overview' => __( 'Enterprise architecture earns its place when it makes decisions faster. We keep the models at the level that supports real choices, publish standards as patterns teams want to reuse, and run governance light enough that it is consulted rather than avoided.', 'invergis' ),
			'includes' => array(
				__( 'Application, data and integration architecture at a usable level', 'invergis' ),
				__( 'Reference patterns teams can adopt rather than interpret', 'invergis' ),
				__( 'Technology standards with a clear exception route', 'invergis' ),
				__( 'Architecture review proportionate to the decision', 'invergis' ),
				__( 'A roadmap from current to target, with the steps costed', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Faster decisions, because the pattern already exists', 'invergis' ),
				__( 'Less accidental duplication across teams', 'invergis' ),
				__( 'Governance teams consult instead of circumvent', 'invergis' ),
			),
		),
		'Cloud Strategy' => array(
			'summary'  => __( 'An independent view on cloud, including where it does not pay.', 'invergis' ),
			'overview' => __( 'Advice on cloud from someone who also sells the migration is worth reading carefully. Here the deliverable is the analysis itself: which workloads have a real case, which do not, what the operating model change costs, and what the honest total is once licensing and egress are counted.', 'invergis' ),
			'includes' => array(
				__( 'Workload-level assessment with the weak cases named', 'invergis' ),
				__( 'Total cost modelled with licensing, egress and support included', 'invergis' ),
				__( 'Provider selection, or a reasoned case for more than one', 'invergis' ),
				__( 'The operating model and skills change, costed', 'invergis' ),
				__( 'A phased plan with decision points between phases', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A cloud case that survives scrutiny', 'invergis' ),
				__( 'Clarity on what should stay where it is', 'invergis' ),
				__( 'A plan you could hand to any implementer', 'invergis' ),
			),
		),
		'Digital Strategy' => array(
			'summary'  => __( 'Where digital changes the business model, not just the tooling.', 'invergis' ),
			'overview' => __( 'Digitising an existing process is efficiency; changing what you sell or how customers reach it is strategy. This work is about the second: where the model itself is under pressure or has an opening, what that would take, and whether the organisation has the appetite for it.', 'invergis' ),
			'includes' => array(
				__( 'Market and competitive analysis focused on model change', 'invergis' ),
				__( 'Customer research into unmet or badly-met needs', 'invergis' ),
				__( 'Options developed with the investment and risk attached', 'invergis' ),
				__( 'Capability gaps named honestly, including cultural ones', 'invergis' ),
				__( 'A sequenced plan with a first step that tests the thesis cheaply', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A clear view of where the model is exposed', 'invergis' ),
				__( 'Options with evidence rather than assertion', 'invergis' ),
				__( 'A cheap first move that proves or kills the idea', 'invergis' ),
			),
		),
		'Technology Assessment' => array(
			'summary'  => __( 'An honest read on what you have, before deciding what to do.', 'invergis' ),
			'overview' => __( 'Plans built on an optimistic view of the current estate fail on contact with it. We look at the architecture, the code, the operations and the team, and report what we find — including where things are better than expected, which is common and usually worth knowing.', 'invergis' ),
			'includes' => array(
				__( 'Architecture and code review against maintainability and risk', 'invergis' ),
				__( 'Security and compliance posture, assessed rather than asserted', 'invergis' ),
				__( 'Operational maturity: delivery, incidents, change', 'invergis' ),
				__( 'Team capability and key-person risk', 'invergis' ),
				__( 'Findings ranked by severity, with effort against each', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A baseline you can plan from', 'invergis' ),
				__( 'Risks surfaced while they are still cheap', 'invergis' ),
				__( 'A prioritised list rather than an undifferentiated one', 'invergis' ),
			),
		),
		'IT Roadmap' => array(
			'summary'  => __( 'Sequence the work against capacity, dependency and budget.', 'invergis' ),
			'overview' => __( 'Most roadmaps assume more capacity than exists and ignore dependencies until they bite. We build against your real delivery capacity, make the dependencies explicit, and phase spend so budget holders can see what lands in which period and what happens if something slips.', 'invergis' ),
			'includes' => array(
				__( 'Initiatives sized against evidence, not against optimism', 'invergis' ),
				__( 'Dependency mapping between initiatives, made explicit', 'invergis' ),
				__( 'Sequencing against real capacity and against risk', 'invergis' ),
				__( 'Budget phasing by period, with the assumptions stated', 'invergis' ),
				__( 'Decision points where the plan can legitimately change', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A plan that fits the team you actually have', 'invergis' ),
				__( 'Dependencies visible before they become blockers', 'invergis' ),
				__( 'Spend a finance director can plan around', 'invergis' ),
			),
		),
		'Solution Architecture' => array(
			'summary'  => __( 'Design one system properly, down to the decisions that matter.', 'invergis' ),
			'overview' => __( 'Solution architecture is where the strategy meets the build. We design the specific system — components, data, integration, non-functional requirements — to the level where an engineering team can start, and we record why each significant choice was made so the next team is not guessing.', 'invergis' ),
			'includes' => array(
				__( 'Component and data design at implementable detail', 'invergis' ),
				__( 'Non-functional requirements stated as numbers', 'invergis' ),
				__( 'Integration contracts specified before the build depends on them', 'invergis' ),
				__( 'Security and compliance requirements designed in', 'invergis' ),
				__( 'Architecture decision records for the choices that will be questioned', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A design a team can build from without re-deciding', 'invergis' ),
				__( 'Performance and availability agreed as figures', 'invergis' ),
				__( 'A written record of why, for whoever comes next', 'invergis' ),
			),
		),
		'Transformation Consulting' => array(
			'summary'  => __( 'Help running a change programme that is already under way.', 'invergis' ),
			'overview' => __( 'Programmes get into trouble in recognisable ways: scope that grew, benefits nobody is tracking, governance that reports green until the month before. We come in to diagnose honestly and help fix it — which sometimes means recommending that a workstream stop.', 'invergis' ),
			'includes' => array(
				__( 'A programme health check with a frank read on status', 'invergis' ),
				__( 'Scope, plan and resourcing re-baselined against reality', 'invergis' ),
				__( 'Governance that surfaces problems early rather than late', 'invergis' ),
				__( 'Benefits tracking reconnected to the original case', 'invergis' ),
				__( 'Change and adoption work for the people affected', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A realistic plan replacing an aspirational one', 'invergis' ),
				__( 'Problems raised while they are still fixable', 'invergis' ),
				__( 'A clear recommendation, including where to stop', 'invergis' ),
			),
		),
	);
}

/**
 * IT Staff Augmentation.
 *
 * @return array<string,array<string,mixed>>
 */
function invergis_capabilities_it_staff_augmentation() {
	return array(
		'Contract Staffing' => array(
			'summary'  => __( 'Engineers for a defined period, productive in their first week.', 'invergis' ),
			'overview' => __( 'Contract staffing works when the people can actually do the work and when onboarding is treated as part of the engagement rather than as your problem. We screen technically rather than on keywords, and we prepare people before day one so the first sprint is not spent orienting.', 'invergis' ),
			'includes' => array(
				__( 'Technical screening by engineers who do the work themselves', 'invergis' ),
				__( 'Shortlists within days, not weeks', 'invergis' ),
				__( 'Onboarding support so the first week is productive', 'invergis' ),
				__( 'Replacement cover if a placement is not working', 'invergis' ),
				__( 'Compliance, contracts and payroll handled', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Capacity added without a permanent headcount decision', 'invergis' ),
				__( 'Contribution inside the first sprint', 'invergis' ),
				__( 'One commercial relationship rather than several', 'invergis' ),
			),
		),
		'Contract-to-Hire' => array(
			'summary'  => __( 'Work together first, decide about permanent after.', 'invergis' ),
			'overview' => __( 'Interviews are a poor predictor of how someone works over months. Contract-to-hire replaces the guess with evidence on both sides: they see the codebase and the team, you see the work, and conversion happens on known terms if both want it.', 'invergis' ),
			'includes' => array(
				__( 'Candidates screened for permanent suitability, not just the contract', 'invergis' ),
				__( 'Conversion terms agreed up front, with no surprise fee', 'invergis' ),
				__( 'A trial period long enough to be meaningful', 'invergis' ),
				__( 'Structured feedback during the contract, not only at the end', 'invergis' ),
				__( 'Employment transfer handled when you convert', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A hiring decision based on months of evidence', 'invergis' ),
				__( 'Lower risk of a costly mis-hire', 'invergis' ),
				__( 'Someone already productive on the day they convert', 'invergis' ),
			),
		),
		'Direct Placement' => array(
			'summary'  => __( 'Permanent hiring, screened by people who can assess the work.', 'invergis' ),
			'overview' => __( 'Technical recruitment fails when the screening is keyword matching. Our screening is done by engineers, so a shortlist is short and everyone on it can do the job. We aim to send fewer candidates, not more.', 'invergis' ),
			'includes' => array(
				__( 'A role defined against the work, not against a wish list', 'invergis' ),
				__( 'Sourcing beyond the people actively applying', 'invergis' ),
				__( 'Technical assessment by practising engineers', 'invergis' ),
				__( 'Support through offer, negotiation and notice period', 'invergis' ),
				__( 'A replacement guarantee if it does not work out', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A shortlist where every name is viable', 'invergis' ),
				__( 'Less of your team\'s time spent interviewing', 'invergis' ),
				__( 'Hires who stay', 'invergis' ),
			),
		),
		'Dedicated Teams' => array(
			'summary'  => __( 'A standing team that works as yours, not as a vendor queue.', 'invergis' ),
			'overview' => __( 'A dedicated team is for work that continues: your backlog, your ceremonies, your definition of done, with people who stay long enough to hold the context. They work as part of your organisation while we handle the employment, retention and cover.', 'invergis' ),
			'includes' => array(
				__( 'A team composed for your stack and the work in hand', 'invergis' ),
				__( 'Integration into your process rather than a parallel one', 'invergis' ),
				__( 'Continuity commitments, so context is not lost every quarter', 'invergis' ),
				__( 'Scaling up or down with agreed notice', 'invergis' ),
				__( 'A named account contact for anything that needs escalating', 'invergis' ),
			),
			'outcomes' => array(
				__( 'A team that knows your system and stays knowing it', 'invergis' ),
				__( 'Predictable capacity and cost', 'invergis' ),
				__( 'Retention and cover as our problem rather than yours', 'invergis' ),
			),
		),
		'Technical Consultants' => array(
			'summary'  => __( 'Senior specialists for the problems a generalist cannot shortcut.', 'invergis' ),
			'overview' => __( 'Some problems need someone who has solved them before — a database that will not perform, an architecture decision with a decade of consequences, a security finding nobody can interpret. These are short, senior engagements aimed at a specific answer and at leaving the capability behind.', 'invergis' ),
			'includes' => array(
				__( 'Specialists matched to the actual problem, not the job title', 'invergis' ),
				__( 'Short engagements scoped to a question', 'invergis' ),
				__( 'Knowledge transfer treated as a deliverable', 'invergis' ),
				__( 'Written recommendations, not verbal advice', 'invergis' ),
				__( 'Follow-up once you have acted on them', 'invergis' ),
			),
			'outcomes' => array(
				__( 'The problem solved rather than worked around', 'invergis' ),
				__( 'Your team able to handle the next one', 'invergis' ),
				__( 'A record of the reasoning, not just the fix', 'invergis' ),
			),
		),
		'Project-Based Resources' => array(
			'summary'  => __( 'A team for a defined piece of work, disbanded when it is done.', 'invergis' ),
			'overview' => __( 'For work with a clear beginning and end, a standing team is the wrong shape. We assemble the mix the project needs, ramp it up and down against the plan, and make sure the handover leaves your team able to own what was built.', 'invergis' ),
			'includes' => array(
				__( 'A team shaped to the project\'s actual phases', 'invergis' ),
				__( 'Ramp-up and ramp-down planned into the schedule', 'invergis' ),
				__( 'Delivery against your process and your definition of done', 'invergis' ),
				__( 'Documentation produced during the work, not after', 'invergis' ),
				__( 'Handover with knowledge transfer before people leave', 'invergis' ),
			),
			'outcomes' => array(
				__( 'The project delivered without permanent headcount', 'invergis' ),
				__( 'Cost that tracks the phase you are in', 'invergis' ),
				__( 'A clean handover rather than a cliff edge', 'invergis' ),
			),
		),
		'Specialized Technology Talent' => array(
			'summary'  => __( 'Hard-to-find skills, sourced from people already working in them.', 'invergis' ),
			'overview' => __( 'For niche skills the market is small and mostly not looking. We source through networks rather than job boards, are honest about availability and rate before you build a plan around it, and will say when a skill is scarce enough that training someone internally is the better answer.', 'invergis' ),
			'includes' => array(
				__( 'Network sourcing for people who are not actively applying', 'invergis' ),
				__( 'A frank read on availability and market rate', 'invergis' ),
				__( 'Assessment by someone who genuinely knows the specialism', 'invergis' ),
				__( 'Alternatives proposed where the skill is very scarce', 'invergis' ),
				__( 'Pairing with your team so the knowledge spreads', 'invergis' ),
			),
			'outcomes' => array(
				__( 'Access to people who are not on the open market', 'invergis' ),
				__( 'Realistic expectations before you commit to a date', 'invergis' ),
				__( 'A skill that does not leave when the contractor does', 'invergis' ),
			),
		),
	);
}

/**
 * The icon assigned to each capability, by service.
 *
 * Chosen one at a time rather than derived, because deriving them does not
 * work: a service's capabilities all share its vocabulary, so Managed IT
 * Services matched the same icon ten times and IT Consulting nine. The cards
 * are meant to be told apart at a glance, which needs a choice per card.
 *
 * A capability missing here still gets an icon — see invergis_capability_icon().
 *
 * @return array<string,array<string,string>>
 */
function invergis_capability_icon_map() {
	return array(
		'digital-transformation' => array(
			'Digital Strategy'          => 'consulting',
			'Legacy Modernization'      => 'transform',
			'Application Modernization' => 'product',
			'Process Automation'        => 'automation',
			'Technology Modernization'  => 'technology',
			'Digital Operating Models'  => 'business',
			'Enterprise Transformation' => 'scalable',
		),
		'cloud' => array(
			'Cloud Strategy'            => 'consulting',
			'Cloud Migration'           => 'transform',
			'Cloud Modernization'       => 'innovation',
			'AWS'                       => 'cloud',
			'Microsoft Azure'           => 'cloud',
			'Google Cloud'              => 'cloud',
			'DevOps'                    => 'automation',
			'Infrastructure Automation' => 'flexible',
			'Cloud Management'          => 'managed',
			'Infrastructure Monitoring' => 'level',
			'Cloud Optimization'        => 'scalable',
		),
		'data-analytics' => array(
			'Data Strategy'               => 'consulting',
			'Data Engineering'            => 'data',
			'Data Warehousing'            => 'business',
			'Business Intelligence'       => 'expertise',
			'Data Visualization'          => 'level',
			'Predictive Analytics'        => 'innovation',
			'Data Governance'             => 'security',
			'Reporting'                   => 'professional',
			'Big Data'                    => 'scalable',
			'Machine Learning Analytics'  => 'ai',
		),
		'artificial-intelligence' => array(
			'AI Strategy & Consulting'   => 'consulting',
			'Generative AI'              => 'ai',
			'Large Language Models'      => 'communications',
			'Machine Learning'           => 'innovation',
			'Natural Language Processing' => 'quote',
			'AI Automation'              => 'automation',
			'AI-Powered Applications'    => 'product',
			'Intelligent Assistants'     => 'user',
			'Predictive Analytics'       => 'level',
			'AI Integration'             => 'transform',
		),
		'digital-experience' => array(
			'UX/UI Design'            => 'experience',
			'Web Applications'        => 'product',
			'Mobile Applications'     => 'flexible',
			'Customer Experience'     => 'partnership',
			'Employee Experience'     => 'user',
			'Digital Commerce'        => 'retail',
			'Personalization'         => 'innovation',
			'Experience Platforms'    => 'technology',
			'Omnichannel Experiences' => 'communications',
		),
		'product-engineering' => array(
			'Product Strategy'          => 'consulting',
			'Product Development'       => 'product',
			'Software Engineering'      => 'technology',
			'Application Development'   => 'innovation',
			'Application Modernization' => 'transform',
			'Quality Engineering'       => 'check',
			'DevOps'                    => 'automation',
			'Product Maintenance'       => 'managed',
			'Product Scalability'       => 'scalable',
		),
		'erp-crm' => array(
			'ERP Implementation' => 'erp',
			'ERP Modernization'  => 'transform',
			'ERP Integration'    => 'partnership',
			'ERP Customization'  => 'flexible',
			'ERP Support'        => 'managed',
			'ERP Migration'      => 'scalable',
			'CRM Implementation' => 'user',
			'CRM Integration'    => 'communications',
			'CRM Customization'  => 'experience',
			'CRM Analytics'      => 'data',
			'CRM Support'        => 'professional',
		),
		'managed-it-services' => array(
			'Infrastructure Management' => 'managed',
			'Application Support'       => 'product',
			'Cloud Management'          => 'cloud',
			'Network Management'        => 'communications',
			'IT Monitoring'             => 'level',
			'Help Desk'                 => 'user',
			'Security Operations'       => 'security',
			'IT Operations'             => 'business',
			'24/7 Support'              => 'clock',
			'Managed Infrastructure'    => 'partnership',
		),
		'it-consulting' => array(
			'IT Strategy'               => 'consulting',
			'Technology Consulting'     => 'expertise',
			'Enterprise Architecture'   => 'business',
			'Cloud Strategy'            => 'cloud',
			'Digital Strategy'          => 'innovation',
			'Technology Assessment'     => 'search',
			'IT Roadmap'                => 'calendar',
			'Solution Architecture'     => 'technology',
			'Transformation Consulting' => 'transform',
		),
		'it-staff-augmentation' => array(
			'Contract Staffing'             => 'staffing',
			'Contract-to-Hire'              => 'partnership',
			'Direct Placement'              => 'user',
			'Dedicated Teams'               => 'expertise',
			'Technical Consultants'         => 'consulting',
			'Project-Based Resources'       => 'briefcase',
			'Specialized Technology Talent' => 'level',
		),
	);
}

/**
 * The icon a capability card shows.
 *
 * The assigned one where there is one; otherwise a keyword match on what the
 * capability is about, so a capability an administrator adds later still gets
 * something sensible; otherwise the service's own icon, which is always a
 * defensible answer for one of its capabilities.
 *
 * Keyword matching is on whole words: "Enterprise Transformation" is not an
 * ERP project because "enterprise" happens to contain those three letters.
 *
 * @param string $name         Capability name.
 * @param string $service_icon The parent service's icon.
 * @param string $service_slug Service slug, for the assigned map.
 * @return string
 */
function invergis_capability_icon( $name, $service_icon = 'default', $service_slug = '' ) {
	$assigned = invergis_capability_icon_map();

	if ( $service_slug && isset( $assigned[ $service_slug ][ $name ] ) ) {
		return $assigned[ $service_slug ][ $name ];
	}

	$map = array(
		'staffing'   => array( 'staffing', 'contract', 'placement', 'teams', 'consultants', 'talent', 'resources' ),
		'managed'    => array( 'managed', 'management', 'support', 'help desk', '24/7', 'operations', 'monitoring', 'network' ),
		'consulting' => array( 'strategy', 'consulting', 'roadmap', 'assessment', 'architecture', 'advisory' ),
		'security'   => array( 'security', 'governance', 'compliance' ),
		'automation' => array( 'automation', 'devops', 'pipelines' ),
		'erp'        => array( 'erp', 'crm' ),
		'experience' => array( 'experience', 'ux', 'ui', 'personalization', 'personalisation', 'omnichannel', 'commerce', 'customer', 'employee' ),
		'data'       => array( 'data', 'warehousing', 'analytics', 'intelligence', 'reporting', 'visualization', 'visualisation' ),
		'ai'         => array( 'ai', 'generative', 'learning', 'language', 'assistants' ),
		'technology' => array( 'technology' ),
		'cloud'      => array( 'cloud', 'aws', 'azure', 'infrastructure' ),
		'product'    => array( 'product', 'application', 'applications', 'software', 'engineering', 'development', 'quality', 'scalability', 'maintenance', 'web', 'mobile' ),
		'business'   => array( 'operating models', 'process', 'workflow' ),
		'transform'  => array( 'modernization', 'modernisation', 'transformation', 'migration', 'integration' ),
	);

	foreach ( $map as $icon => $needles ) {
		foreach ( $needles as $needle ) {
			if ( preg_match( '/\b' . preg_quote( $needle, '/' ) . '\b/i', $name ) ) {
				return $icon;
			}
		}
	}

	return $service_icon ? $service_icon : 'default';
}
