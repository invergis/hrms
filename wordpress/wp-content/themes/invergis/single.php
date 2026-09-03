<?php
/**
 * A single blog post.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();
	?>
	<article <?php post_class( 'entry entry--post' ); ?>>
		<header class="entry-header">
			<div class="container container--narrow">
				<?php invergis_breadcrumbs(); ?>

				<p class="entry-meta">
					<time class="entry-meta__date" datetime="<?php echo esc_attr( get_the_date( DATE_W3C ) ); ?>"><?php echo esc_html( get_the_date() ); ?></time>
					<span class="entry-meta__reading"><?php echo esc_html( invergis_reading_time( get_the_ID() ) ); ?></span>
				</p>

				<h1 class="entry-title"><?php the_title(); ?></h1>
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
						'before' => '<nav class="page-links" aria-label="' . esc_attr__( 'Article pages', 'invergis' ) . '">',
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
