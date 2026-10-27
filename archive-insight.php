<?php
/**
 * Insights archive, also used for insight taxonomy terms.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

$invergis_term = ( is_tax() ) ? get_queried_object() : null;

invergis_page_hero(
	array(
		'eyebrow'       => __( 'Insights', 'invergis' ),
		'title'         => $invergis_term ? $invergis_term->name : __( 'Insights & Perspectives', 'invergis' ),
		'text'          => $invergis_term
			? wp_strip_all_tags( (string) term_description( $invergis_term ) )
			: __( 'Research, engineering practice and market perspective from the teams delivering the work.', 'invergis' ),
		'primary_label' => '',
	)
);
?>

<section class="section section--insight-list">
	<div class="container">
		<?php if ( have_posts() ) : ?>
			<div class="card-grid card-grid--insights">
				<?php
				while ( have_posts() ) :
					the_post();
					get_template_part( 'template-parts/cards/insight' );
				endwhile;
				?>
			</div>

			<?php invergis_pagination(); ?>
		<?php else : ?>
			<p class="empty-state"><?php esc_html_e( 'No insights have been published in this category yet.', 'invergis' ); ?></p>
		<?php endif; ?>
	</div>
</section>

<?php
// The closing argument, with its illustration, before the ask — as on the
// services and industries archives. It takes the mist ground here because the
// list above it is white; see .section--insight-list + .section--why.
get_template_part( 'template-parts/home/why' );

get_template_part( 'template-parts/home/cta' );

get_footer();
