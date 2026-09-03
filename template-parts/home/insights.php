<?php
/**
 * Homepage insights.
 *
 * Content is queried, never hard-coded: publishing an insight updates the
 * homepage with no template change.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_insights = new WP_Query(
	array(
		'post_type'              => 'insight',
		'post_status'            => 'publish',
		'posts_per_page'         => 3,
		'no_found_rows'          => true,
		'ignore_sticky_posts'    => true,
		'update_post_term_cache' => true,
	)
);

if ( ! $invergis_insights->have_posts() ) {
	return;
}
?>
<section class="section section--insights">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow'    => __( 'Insights', 'invergis' ),
				'heading'    => invergis_mod( 'insights_heading', __( 'Insights & Perspectives', 'invergis' ) ),
				'link_label' => __( 'All insights', 'invergis' ),
				'link_url'   => get_post_type_archive_link( 'insight' ),
			)
		);
		?>

		<div class="card-grid card-grid--insights">
			<?php
			while ( $invergis_insights->have_posts() ) :
				$invergis_insights->the_post();
				get_template_part( 'template-parts/cards/insight' );
			endwhile;
			wp_reset_postdata();
			?>
		</div>
	</div>
</section>
