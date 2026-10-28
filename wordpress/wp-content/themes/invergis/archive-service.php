<?php
/**
 * The services archive — the /services/ landing page.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

invergis_page_hero(
	array(
		'eyebrow'         => __( 'What We Do', 'invergis' ),
		'title'           => __( 'End-to-End Technology Solutions', 'invergis' ),
		'text'            => __( 'Nine connected practices spanning strategy, engineering, enterprise platforms and managed operations — delivered by one accountable team.', 'invergis' ),
		'secondary_label' => __( 'View industries', 'invergis' ),
		'secondary_url'   => (string) get_post_type_archive_link( 'industry' ),
	)
);

get_template_part(
	'template-parts/service/overview',
	null,
	array( 'overview' => invergis_mod( 'services_overview' ) )
);
?>

<?php
/*
 * The same class the homepage block uses, so the archive's cards get the same
 * navy treatment rather than a second copy of it — the grid overlay with it,
 * so the band has the depth the homepage one does.
 */
?>
<section class="section section--services">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="container">
		<div class="card-grid card-grid--services">
			<?php
			foreach ( invergis_get_services() as $invergis_index => $invergis_service ) {
				get_template_part(
					'template-parts/cards/service',
					null,
					array(
						'service' => $invergis_service,
						'index'   => $invergis_index,
					)
				);
			}
			?>
		</div>
	</div>
</section>

<?php
get_template_part(
	'template-parts/service/stack',
	null,
	array(
		'eyebrow' => __( 'Our stack', 'invergis' ),
		'heading' => __( 'From capability to business outcome', 'invergis' ),
	)
);

get_template_part( 'template-parts/service/approach' );
get_template_part( 'template-parts/service/industries' );

// The closing argument, with its illustration, before the ask. It goes after
// the navy industries strip rather than between the two white sections above
// it, so the page keeps alternating grounds.
get_template_part( 'template-parts/home/why' );

get_template_part( 'template-parts/home/cta' );

get_footer();
