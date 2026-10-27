<?php
/**
 * Our approach — a horizontal timeline on desktop, vertical on mobile.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_steps = invergis_default_approach();

// Its own setting rather than the Our Approach page's, so each section's image
// is where that section's settings are. Both default to the same drawing: it is
// the same five phases either way.
$invergis_image = (string) invergis_mod( 'approach_image' );
?>
<section class="section section--approach">
	<div class="container">
		<div class="head-row">
			<?php
			invergis_section_header(
				array(
					'eyebrow' => __( 'How We Work', 'invergis' ),
					'heading' => invergis_mod( 'approach_heading', __( 'Our Approach', 'invergis' ) ),
					'text'    => __( 'A sequence built to prove value early and keep proving it — not a methodology diagram that stops at kickoff.', 'invergis' ),
				)
			);
			?>

			<?php if ( $invergis_image ) : ?>
				<figure class="head-row__media" data-reveal>
					<img src="<?php echo esc_url( $invergis_image ); ?>" alt="" loading="lazy" decoding="async">
				</figure>
			<?php endif; ?>
		</div>

		<ol class="approach" data-approach>
			<?php foreach ( $invergis_steps as $invergis_index => $invergis_step ) : ?>
				<li class="approach__step<?php echo 0 === $invergis_index ? ' is-active' : ''; ?>" data-approach-step data-reveal data-reveal-delay="<?php echo esc_attr( $invergis_index * 70 ); ?>">
					<button type="button" class="approach__trigger" aria-expanded="<?php echo 0 === $invergis_index ? 'true' : 'false'; ?>" aria-controls="approach-body-<?php echo esc_attr( $invergis_index ); ?>">
						<span class="approach__number"><?php echo esc_html( $invergis_step['number'] ); ?></span>
						<span class="approach__title"><?php echo esc_html( $invergis_step['title'] ); ?></span>
					</button>

					<div class="approach__body" id="approach-body-<?php echo esc_attr( $invergis_index ); ?>">
						<p><?php echo esc_html( $invergis_step['text'] ); ?></p>
					</div>
				</li>
			<?php endforeach; ?>
		</ol>
	</div>
</section>
