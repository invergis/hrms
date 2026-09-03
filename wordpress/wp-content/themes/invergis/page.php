<?php
/**
 * The default page template.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	if ( invergis_page_built_with_elementor( get_the_ID() ) ) {
		the_content();
		continue;
	}
	?>
	<article <?php post_class( 'entry entry--page' ); ?>>
		<header class="page-header">
			<div class="container container--narrow">
				<?php invergis_breadcrumbs(); ?>
				<h1 class="page-header__title"><?php the_title(); ?></h1>

				<?php if ( has_excerpt() ) : ?>
					<p class="page-header__lead"><?php echo esc_html( get_the_excerpt() ); ?></p>
				<?php endif; ?>
			</div>
		</header>

		<?php if ( has_post_thumbnail() ) : ?>
			<figure class="entry-media">
				<div class="container">
					<?php the_post_thumbnail( 'invergis-feature', array( 'fetchpriority' => 'high', 'decoding' => 'async' ) ); ?>
				</div>
			</figure>
		<?php endif; ?>

		<div class="container container--narrow">
			<div class="entry-content">
				<?php
				the_content();

				wp_link_pages(
					array(
						'before' => '<nav class="page-links" aria-label="' . esc_attr__( 'Page sections', 'invergis' ) . '">',
						'after'  => '</nav>',
					)
				);
				?>
			</div>

			<?php
			if ( comments_open() || get_comments_number() ) {
				comments_template();
			}
			?>
		</div>
	</article>
	<?php
endwhile;

get_template_part( 'template-parts/home/cta' );

get_footer();
