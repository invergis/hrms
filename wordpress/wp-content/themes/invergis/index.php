<?php
/**
 * The fallback template required of every WordPress theme.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

invergis_page_hero(
	array(
		'title'         => is_home() && ! is_front_page() ? get_the_title( (int) get_option( 'page_for_posts' ) ) : __( 'Latest', 'invergis' ),
		'primary_label' => '',
	)
);
?>

<section class="section">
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
			<p class="empty-state"><?php esc_html_e( 'Nothing has been published yet.', 'invergis' ); ?></p>
		<?php endif; ?>
	</div>
</section>

<?php
get_footer();
