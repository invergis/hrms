<?php
/**
 * A single insight article.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();
	?>
	<article <?php post_class( 'entry entry--insight' ); ?>>
		<header class="entry-header">
			<div class="container container--narrow">
				<?php invergis_breadcrumbs(); ?>

				<?php invergis_insight_meta(); ?>

				<h1 class="entry-title"><?php the_title(); ?></h1>

				<?php if ( has_excerpt() ) : ?>
					<p class="entry-standfirst"><?php echo esc_html( get_the_excerpt() ); ?></p>
				<?php endif; ?>

				<div class="entry-byline">
					<?php echo get_avatar( get_the_author_meta( 'ID' ), 40, '', '', array( 'class' => 'entry-byline__avatar' ) ); ?>
					<div>
						<p class="entry-byline__name"><?php the_author(); ?></p>
						<p class="entry-byline__role"><?php echo esc_html( get_the_author_meta( 'description' ) ? wp_trim_words( get_the_author_meta( 'description' ), 8, '' ) : __( 'Contributor', 'invergis' ) ); ?></p>
					</div>
				</div>
			</div>
		</header>

		<?php if ( has_post_thumbnail() ) : ?>
			<figure class="entry-media">
				<div class="container">
					<?php the_post_thumbnail( 'invergis-feature', array( 'fetchpriority' => 'high', 'decoding' => 'async' ) ); ?>
				</div>
			</figure>
		<?php endif; ?>

		<div class="entry-layout container">
			<div class="entry-content">
				<?php
				the_content();

				wp_link_pages(
					array(
						'before' => '<nav class="page-links" aria-label="' . esc_attr__( 'Article pages', 'invergis' ) . '">',
						'after'  => '</nav>',
					)
				);

				$invergis_tags = get_the_terms( get_the_ID(), 'insight_tag' );
				if ( $invergis_tags && ! is_wp_error( $invergis_tags ) ) :
					?>
					<ul class="entry-tags">
						<?php foreach ( $invergis_tags as $invergis_tag ) : ?>
							<li><a href="<?php echo esc_url( (string) get_term_link( $invergis_tag ) ); ?>">#<?php echo esc_html( $invergis_tag->name ); ?></a></li>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>
			</div>

			<?php if ( is_active_sidebar( 'insights-sidebar' ) ) : ?>
				<aside class="entry-sidebar" aria-label="<?php esc_attr_e( 'Related resources', 'invergis' ); ?>">
					<?php dynamic_sidebar( 'insights-sidebar' ); ?>
				</aside>
			<?php endif; ?>
		</div>
	</article>

	<?php
	$invergis_related = invergis_related_insights( get_the_ID(), 3 );

	if ( $invergis_related ) :
		?>
		<section class="section section--muted section--related">
			<div class="container">
				<?php
				invergis_section_header(
					array(
						'eyebrow' => __( 'Keep reading', 'invergis' ),
						'heading' => __( 'Related insights', 'invergis' ),
					)
				);
				?>

				<div class="card-grid card-grid--insights">
					<?php
					global $post;
					foreach ( $invergis_related as $post ) : // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- Standard secondary-loop pattern.
						setup_postdata( $post );
						get_template_part( 'template-parts/cards/insight' );
					endforeach;
					wp_reset_postdata();
					?>
				</div>
			</div>
		</section>
		<?php
	endif;

	if ( comments_open() || get_comments_number() ) {
		echo '<div class="container container--narrow">';
		comments_template();
		echo '</div>';
	}

	get_template_part( 'template-parts/home/cta' );

endwhile;

get_footer();
