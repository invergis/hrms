<?php
/**
 * The generic archive template.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

invergis_page_hero(
	array(
		'eyebrow'       => post_type_archive_title( '', false ) ? '' : __( 'Archive', 'invergis' ),
		'title'         => wp_strip_all_tags( get_the_archive_title() ),
		'text'          => wp_strip_all_tags( (string) get_the_archive_description() ),
		'primary_label' => '',
	)
);
?>

<section class="section section--archive-list">
	<div class="container">
		<?php if ( have_posts() ) : ?>
			<div class="card-grid card-grid--insights">
				<?php
				while ( have_posts() ) :
					the_post();

					if ( 'case_study' === get_post_type() ) {
						get_template_part( 'template-parts/cards/case-study' );
					} elseif ( 'job' === get_post_type() ) {
						get_template_part( 'template-parts/cards/job' );
					} else {
						get_template_part( 'template-parts/cards/insight' );
					}
				endwhile;
				?>
			</div>

			<?php invergis_pagination(); ?>
		<?php else : ?>
			<p class="empty-state"><?php esc_html_e( 'Nothing has been published here yet.', 'invergis' ); ?></p>
		<?php endif; ?>
	</div>
</section>

<?php
/*
 * The closing argument, with its illustration, before the ask — as on the
 * services, industries and insights archives. Mist ground, because the list
 * above is white; see .section--archive-list.
 *
 * Only on the post type archives this template serves, which is where someone
 * is reading our own work: the case studies and whitepapers indexes. The
 * blog's category, tag, date and author archives stay plain — a sales argument
 * under a list of posts from March is filler.
 */
if ( is_post_type_archive() ) {
	get_template_part( 'template-parts/home/why' );
}

get_template_part( 'template-parts/home/cta' );

get_footer();
