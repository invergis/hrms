<?php
/**
 * Our Approach — the five delivery phases, each opened up.
 *
 * The compact timeline used on the homepage and service pages answers "what
 * are the stages". This answers the question a buyer actually has: what
 * happens in each one, and what am I holding at the end of it. So each phase
 * carries its own paragraph and a list of outputs, and an index runs alongside
 * to keep the shape of the whole visible while reading one part of it.
 *
 * The index is a plain list of in-page links. A small script marks which phase
 * is in view; without it the links still work and every phase is still there,
 * because nothing here is hidden to begin with.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_steps = invergis_default_approach();

if ( ! $invergis_steps ) {
	return;
}

// Asked for here rather than by the page template: an Elementor widget can
// drop this section on any page, and the index should track there too.
wp_enqueue_script( 'invergis-approach' );

$invergis_image = (string) invergis_mod( 'about_approach_image' );
?>
<section class="section section--our-approach" id="our-approach">
	<div class="container">
		<div class="head-row">
			<?php
			invergis_section_header(
				array(
					// The eyebrow names the topic; the heading is the administrator's
					// to change and already defaults to "Our Approach".
					'eyebrow' => __( 'How We Work', 'invergis' ),
					'heading' => invergis_mod( 'approach_heading' ),
					'text'    => __( 'Five phases, run in this order on every engagement. Each one ends with something you can hold us to rather than a stage gate we mark ourselves against.', 'invergis' ),
				)
			);
			?>

			<?php if ( $invergis_image ) : ?>
				<figure class="head-row__media" data-reveal>
					<img src="<?php echo esc_url( $invergis_image ); ?>" alt="" loading="lazy" decoding="async">
				</figure>
			<?php endif; ?>
		</div>

		<div class="approach-detail" data-approach-detail>
			<?php // Decorative: every entry repeats a heading that follows it. ?>
			<nav class="approach-detail__index" aria-hidden="true">
				<ol class="approach-index">
					<?php foreach ( $invergis_steps as $invergis_index => $invergis_step ) : ?>
						<li class="approach-index__item<?php echo 0 === $invergis_index ? ' is-current' : ''; ?>" data-approach-index>
							<a class="approach-index__link" href="#approach-phase-<?php echo esc_attr( $invergis_step['number'] ); ?>" tabindex="-1">
								<span class="approach-index__number"><?php echo esc_html( $invergis_step['number'] ); ?></span>
								<span class="approach-index__title"><?php echo esc_html( $invergis_step['title'] ); ?></span>
							</a>
						</li>
					<?php endforeach; ?>
				</ol>
			</nav>

			<ol class="approach-detail__phases">
				<?php foreach ( $invergis_steps as $invergis_index => $invergis_step ) : ?>
					<li
						class="approach-phase"
						id="approach-phase-<?php echo esc_attr( $invergis_step['number'] ); ?>"
						data-approach-phase
						data-reveal
						data-reveal-delay="<?php echo esc_attr( min( $invergis_index, 2 ) * 60 ); ?>"
					>
						<div class="approach-phase__head">
							<span class="approach-phase__number" aria-hidden="true"><?php echo esc_html( $invergis_step['number'] ); ?></span>

							<div class="approach-phase__heading">
								<h3 class="approach-phase__title"><?php echo esc_html( $invergis_step['title'] ); ?></h3>

								<?php if ( ! empty( $invergis_step['marker'] ) ) : ?>
									<p class="approach-phase__marker"><?php echo esc_html( $invergis_step['marker'] ); ?></p>
								<?php endif; ?>
							</div>
						</div>

						<div class="approach-phase__body">
							<p class="approach-phase__lead">
								<?php echo esc_html( ! empty( $invergis_step['lead'] ) ? $invergis_step['lead'] : $invergis_step['text'] ); ?>
							</p>

							<?php if ( ! empty( $invergis_step['outputs'] ) ) : ?>
								<div class="approach-phase__outputs">
									<h4 class="approach-phase__outputs-label"><?php esc_html_e( 'What you leave the phase with', 'invergis' ); ?></h4>

									<ul class="approach-phase__list">
										<?php foreach ( $invergis_step['outputs'] as $invergis_output ) : ?>
											<li class="approach-phase__output">
												<span class="approach-phase__mark" aria-hidden="true"><?php invergis_icon( 'check', array( 'size' => 16 ) ); ?></span>
												<span><?php echo esc_html( $invergis_output ); ?></span>
											</li>
										<?php endforeach; ?>
									</ul>
								</div>
							<?php endif; ?>
						</div>
					</li>
				<?php endforeach; ?>
			</ol>
		</div>
	</div>
</section>
