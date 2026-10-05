<?php
/**
 * A single insight article.
 *
 * The header is two columns on desktop — the billing on the left, the article's
 * image on the right — so the page opens at full width rather than as a narrow
 * column with empty space beside it. The body returns to a reading measure,
 * with the article's own headings as a table of contents alongside it.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	$invergis_author = invergis_article_author();

	// The content is rendered up front so its headings can be collected for the
	// contents list and given the ids that list links to.
	$invergis_article = invergis_article_toc( apply_filters( 'the_content', get_the_content() ) );
	$invergis_toc     = count( $invergis_article['items'] ) >= 2 ? $invergis_article['items'] : array();
	?>
	<article <?php post_class( 'entry entry--insight' ); ?>>
		<div class="container">
			<?php invergis_breadcrumbs(); ?>
		</div>

		<header class="article-hero">
			<div class="container article-hero__inner">
				<div class="article-hero__copy">
					<?php invergis_insight_meta(); ?>

					<h1 class="article-hero__title"><?php the_title(); ?></h1>

					<?php if ( has_excerpt() ) : ?>
						<p class="article-hero__excerpt"><?php echo esc_html( get_the_excerpt() ); ?></p>
					<?php endif; ?>

					<div class="article-author">
						<span class="article-author__avatar" aria-hidden="true"><?php echo esc_html( $invergis_author['initials'] ); ?></span>
						<span class="article-author__text">
							<span class="article-author__name">
								<?php
								printf(
									/* translators: %s: author or company name. */
									esc_html__( 'By %s', 'invergis' ),
									esc_html( $invergis_author['name'] )
								);
								?>
							</span>
							<span class="article-author__role"><?php echo esc_html( $invergis_author['role'] ); ?></span>
						</span>
					</div>
				</div>

				<figure class="article-hero__media">
					<?php invergis_thumbnail( get_the_ID(), 'invergis-feature', 'ai', true ); ?>
				</figure>
			</div>
		</header>

		<div class="container article-layout<?php echo $invergis_toc ? '' : ' article-layout--wide'; ?>">
			<div class="entry-content">
				<?php
				echo wp_kses_post( $invergis_article['html'] );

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

			<?php if ( $invergis_toc ) : ?>
				<aside class="article-toc" aria-labelledby="article-toc-title">
					<div class="article-toc__inner">
						<p class="article-toc__title" id="article-toc-title"><?php esc_html_e( 'On this page', 'invergis' ); ?></p>
						<ol class="article-toc__list">
							<?php foreach ( $invergis_toc as $invergis_i => $invergis_item ) : ?>
								<li class="article-toc__item article-toc__item--h<?php echo esc_attr( (string) $invergis_item['level'] ); ?>">
									<a href="#<?php echo esc_attr( $invergis_item['id'] ); ?>">
										<span class="article-toc__index"><?php echo esc_html( str_pad( (string) ( $invergis_i + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></span>
										<?php echo esc_html( $invergis_item['text'] ); ?>
									</a>
								</li>
							<?php endforeach; ?>
						</ol>
					</div>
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

	get_template_part( 'template-parts/home/cta' );

endwhile;

get_footer();
