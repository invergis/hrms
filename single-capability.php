<?php
/**
 * A single capability.
 *
 * What sits behind one name in a service's capability list: what the work is,
 * what it covers, what the client is left with, and the way back up to the
 * service and across to its siblings.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	if ( invergis_page_built_with_elementor( get_the_ID() ) ) {
		the_content();
		get_footer();
		return;
	}

	$invergis_service  = invergis_capability_service( get_the_ID() );
	$invergis_includes = invergis_lines_to_array( get_post_meta( get_the_ID(), '_invergis_includes', true ) );
	$invergis_outcomes = invergis_lines_to_array( get_post_meta( get_the_ID(), '_invergis_outcomes', true ) );
	$invergis_siblings = invergis_capability_siblings( get_the_ID() );

	invergis_page_hero(
		array(
			'eyebrow'         => $invergis_service ? $invergis_service['title'] : __( 'What We Do', 'invergis' ),
			'title'           => get_the_title(),
			'text'            => get_the_excerpt(),
			'primary_label'   => invergis_cta_label(),
			'primary_url'     => invergis_cta_url(),
			'secondary_label' => $invergis_service
				/* translators: %s: service name. */
				? sprintf( __( 'All of %s', 'invergis' ), $invergis_service['menu_title'] )
				: '',
			'secondary_url'   => $invergis_service ? $invergis_service['url'] : '',
		)
	);

	get_template_part(
		'template-parts/service/overview',
		null,
		array(
			'eyebrow'  => __( 'Overview', 'invergis' ),
			'overview' => '',
			'content'  => true,
		)
	);

	if ( $invergis_includes || $invergis_outcomes ) :
		?>
		<section class="section section--muted section--cap-detail">
			<div class="container">
				<div class="cap-detail">
					<?php if ( $invergis_includes ) : ?>
						<div class="cap-detail__column" data-reveal>
							<h2 class="cap-detail__heading"><?php esc_html_e( 'What the engagement covers', 'invergis' ); ?></h2>

							<ul class="cap-detail__list">
								<?php foreach ( $invergis_includes as $invergis_item ) : ?>
									<li class="cap-detail__item">
										<span class="cap-detail__mark" aria-hidden="true"><?php invergis_icon( 'check', array( 'size' => 18 ) ); ?></span>
										<span><?php echo esc_html( $invergis_item ); ?></span>
									</li>
								<?php endforeach; ?>
							</ul>
						</div>
					<?php endif; ?>

					<?php if ( $invergis_outcomes ) : ?>
						<div class="cap-detail__column cap-detail__column--outcomes" data-reveal data-reveal-delay="80">
							<h2 class="cap-detail__heading"><?php esc_html_e( 'What you leave with', 'invergis' ); ?></h2>

							<ul class="cap-detail__list">
								<?php foreach ( $invergis_outcomes as $invergis_item ) : ?>
									<li class="cap-detail__item">
										<span class="cap-detail__mark" aria-hidden="true"><?php invergis_icon( 'arrow-right', array( 'size' => 18 ) ); ?></span>
										<span><?php echo esc_html( $invergis_item ); ?></span>
									</li>
								<?php endforeach; ?>
							</ul>
						</div>
					<?php endif; ?>
				</div>
			</div>
		</section>
		<?php
	endif;

	if ( $invergis_siblings && $invergis_service ) :
		?>
		<section class="section section--cap-siblings">
			<div class="container">
				<?php
				invergis_section_header(
					array(
						'eyebrow'    => $invergis_service['title'],
						'heading'    => __( 'The rest of this practice', 'invergis' ),
						'layout'     => 'split',
						'link_label' => __( 'See the full service', 'invergis' ),
						'link_url'   => $invergis_service['url'],
						'link_style' => 'secondary',
					)
				);
				?>

				<ul class="cap-siblings">
					<?php foreach ( $invergis_siblings as $invergis_index => $invergis_sibling ) : ?>
						<li>
							<a class="cap-sibling" href="<?php echo esc_url( $invergis_sibling['url'] ); ?>" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 3 ) * 60 ); ?>">
								<span class="cap-sibling__label"><?php echo esc_html( $invergis_sibling['label'] ); ?></span>
								<?php invergis_icon( 'arrow-up-right', array( 'size' => 16 ) ); ?>
							</a>
						</li>
					<?php endforeach; ?>
				</ul>
			</div>
		</section>
		<?php
	endif;

	get_template_part(
		'template-parts/home/cta',
		null,
		array(
			'heading' => get_the_title() . __( ', scoped to your estate', 'invergis' ),
			'text'    => __( 'Tell us where you are and what it has to be worth. We will come back with a scope, a sequence and a number.', 'invergis' ),
		)
	);

endwhile;

get_footer();
