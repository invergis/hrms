<?php
/**
 * Template Name: Full Width (no container)
 * Template Post Type: page
 *
 * For pages assembled in Elementor or the block editor: the theme contributes
 * only the header, footer and design tokens.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();
	?>
	<div <?php post_class( 'entry entry--full' ); ?>>
		<?php the_content(); ?>
	</div>
	<?php
endwhile;

get_footer();
