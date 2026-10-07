<?php
/**
 * A single case study.
 *
 * Three sections — the challenge, the transformation, the impact — each a set
 * of question-and-answer pairs an editor fills in rather than prose they have
 * to structure themselves. A section with nothing in it is not rendered, so a
 * part-written case study reads as shorter rather than as broken.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	$invergis_id      = get_the_ID();
	$invergis_summary = trim( (string) get_post_meta( $invergis_id, '_invergis_cs_summary', true ) );

	$invergis_sections = array(
		array(
			'heading' => __( 'The challenge', 'invergis' ),
			'pairs'   => invergis_lines_to_pairs( (string) get_post_meta( $invergis_id, '_invergis_cs_challenge', true ) ),
			'style'   => 'qa',
		),
		array(
			'heading' => __( 'The transformation', 'invergis' ),
			'pairs'   => invergis_lines_to_pairs( (string) get_post_meta( $invergis_id, '_invergis_cs_transformation', true ) ),
			'style'   => 'qa',
		),
		array(
			'heading' => __( 'The impact', 'invergis' ),
			'pairs'   => invergis_lines_to_pairs( (string) get_post_meta( $invergis_id, '_invergis_cs_impact', true ) ),
			'style'   => 'metrics',
		),
	);

	$invergis_sections = array_values(
		array_filter(
			$invergis_sections,
			static function ( $invergis_section ) {
				return ! empty( $invergis_section['pairs'] );
			}
		)
	);

	// The tags across the top: what this is, then where and for whom.
	$invergis_tags = array( __( 'Case Studies', 'invergis' ) );
	foreach ( array( 'cs_region', 'cs_sector' ) as $invergis_key ) {
		$invergis_value = trim( (string) get_post_meta( $invergis_id, '_invergis_' . $invergis_key, true ) );
		if ( '' !== $invergis_value ) {
			$invergis_tags[] = $invergis_value;
		}
	}
	?>
	<article <?php post_class( 'entry entry--case-study case-study' ); ?>>
		<div class="container">
			<?php invergis_breadcrumbs(); ?>

			<ul class="case-study__tags">
				<?php foreach ( $invergis_tags as $invergis_tag ) : ?>
					<li><?php echo esc_html( $invergis_tag ); ?></li>
				<?php endforeach; ?>
			</ul>

			<h1 class="case-study__title"><?php the_title(); ?></h1>

			<?php if ( has_excerpt() ) : ?>
				<p class="case-study__standfirst"><?php echo esc_html( get_the_excerpt() ); ?></p>
			<?php endif; ?>
		</div>

		<?php
		/*
		 * The first section, the quote and the rest are siblings of the grid
		 * rather than the quote being nested beside the lot. That is what lets
		 * one column order them first-section → quote → rest on a narrow
		 * screen, which is where the quote belongs, with no duplicated markup.
		 */
		?>
		<div class="container case-study__body">
			<?php foreach ( $invergis_sections as $invergis_i => $invergis_section ) : ?>
				<?php if ( 1 === $invergis_i ) : ?>
					<?php if ( $invergis_summary ) : ?>
						<aside class="case-study__summary" aria-label="<?php esc_attr_e( 'In summary', 'invergis' ); ?>">
							<p><?php echo esc_html( $invergis_summary ); ?></p>
						</aside>
					<?php endif; ?>
					<div class="case-study__rest">
				<?php endif; ?>

					<section class="case-study__section<?php echo 0 === $invergis_i ? ' case-study__section--lead' : ''; ?>">
						<h2 class="case-study__heading"><?php echo esc_html( $invergis_section['heading'] ); ?></h2>

						<?php if ( 'metrics' === $invergis_section['style'] ) : ?>
							<ul class="case-study__metrics">
								<?php foreach ( $invergis_section['pairs'] as $invergis_pair ) : ?>
									<li>
										<strong><?php echo esc_html( $invergis_pair['title'] ); ?></strong>
										<?php if ( $invergis_pair['text'] ) : ?>
											<span><?php echo esc_html( $invergis_pair['text'] ); ?></span>
										<?php endif; ?>
									</li>
								<?php endforeach; ?>
							</ul>
						<?php else : ?>
							<dl class="case-study__qa">
								<?php foreach ( $invergis_section['pairs'] as $invergis_pair ) : ?>
									<dt><?php echo esc_html( $invergis_pair['title'] ); ?></dt>
									<?php if ( $invergis_pair['text'] ) : ?>
										<dd><?php echo esc_html( $invergis_pair['text'] ); ?></dd>
									<?php endif; ?>
								<?php endforeach; ?>
							</dl>
						<?php endif; ?>
					</section>
			<?php endforeach; ?>

			<?php if ( count( $invergis_sections ) > 1 ) : ?>
				</div><!-- .case-study__rest -->
			<?php elseif ( $invergis_summary ) : ?>
				<aside class="case-study__summary" aria-label="<?php esc_attr_e( 'In summary', 'invergis' ); ?>">
					<p><?php echo esc_html( $invergis_summary ); ?></p>
				</aside>
			<?php endif; ?>

			<?php if ( trim( wp_strip_all_tags( get_the_content() ) ) ) : ?>
				<div class="entry-content case-study__prose"><?php the_content(); ?></div>
			<?php endif; ?>
		</div>
	</article>

	<?php
	$invergis_related = invergis_related_insights( $invergis_id, 3 );

	if ( $invergis_related ) :
		?>
		<section class="section section--muted section--related">
			<div class="container">
				<?php
				invergis_section_header(
					array(
						'eyebrow' => __( 'Keep reading', 'invergis' ),
						'heading' => __( 'Related articles', 'invergis' ),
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
