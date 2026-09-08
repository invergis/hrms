<?php
/**
 * Case studies named on a service record.
 *
 * @package Invergis
 *
 * @var array $args service.
 */

defined( 'ABSPATH' ) || exit;

$invergis_service = isset( $args['service'] ) ? $args['service'] : null;

if ( ! $invergis_service || empty( $invergis_service['case_studies'] ) ) {
	return;
}

$invergis_query = new WP_Query(
	array(
		'post_type'      => 'case_study',
		'post_status'    => 'publish',
		'post_name__in'  => array_map( 'sanitize_title', $invergis_service['case_studies'] ),
		'posts_per_page' => 3,
		'no_found_rows'  => true,
	)
);

if ( ! $invergis_query->have_posts() ) {
	return;
}
?>
<section class="section section--related">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Proof', 'invergis' ),
				'heading' => __( 'Related case studies', 'invergis' ),
			)
		);
		?>

		<div class="card-grid card-grid--insights">
			<?php
			while ( $invergis_query->have_posts() ) {
				$invergis_query->the_post();
				get_template_part( 'template-parts/cards/case-study' );
			}
			wp_reset_postdata();
			?>
		</div>
	</div>
</section>
