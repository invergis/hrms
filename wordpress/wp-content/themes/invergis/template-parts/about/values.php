<?php
/**
 * Our Core Values — numbered, because they are a list a team is held to
 * rather than a set of interchangeable tiles.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_values = invergis_default_values();

if ( ! $invergis_values ) {
	return;
}

$invergis_image = (string) invergis_mod( 'about_values_image' );
?>
<section class="section section--values" id="values">
	<div class="container">
		<?php // The header caps at 780px, so the drawing goes in the slack beside it. ?>
		<div class="values-head">
			<?php
			invergis_section_header(
				array(
					'eyebrow' => __( 'Our Core Values', 'invergis' ),
					'heading' => invergis_mod( 'about_values_heading' ),
					'text'    => __( 'Six commitments that decide how an engagement is run when the schedule is under pressure — which is the only time they count.', 'invergis' ),
				)
			);
			?>

			<?php if ( $invergis_image ) : ?>
				<figure class="values-head__media" data-reveal>
					<img src="<?php echo esc_url( $invergis_image ); ?>" alt="" loading="lazy" decoding="async">
				</figure>
			<?php endif; ?>
		</div>

		<ol class="value-list">
			<?php foreach ( $invergis_values as $invergis_index => $invergis_value ) : ?>
				<li class="value-card" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 3 ) * 60 ); ?>">
					<span class="value-card__index" aria-hidden="true"><?php echo esc_html( str_pad( (string) ( $invergis_index + 1 ), 2, '0', STR_PAD_LEFT ) ); ?></span>
					<span class="value-card__icon" aria-hidden="true"><?php invergis_icon( $invergis_value['icon'], array( 'size' => 22 ) ); ?></span>
					<h3 class="value-card__title"><?php echo esc_html( $invergis_value['title'] ); ?></h3>
					<p class="value-card__text"><?php echo esc_html( $invergis_value['text'] ); ?></p>
				</li>
			<?php endforeach; ?>
		</ol>
	</div>
</section>
