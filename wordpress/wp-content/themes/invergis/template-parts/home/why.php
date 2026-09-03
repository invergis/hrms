<?php
/**
 * Why organizations choose us.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_reasons = invergis_default_differentiators();
?>
<section class="section section--why">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Why Us', 'invergis' ),
				'heading' => invergis_mod( 'why_heading', __( 'Why Organizations Choose Us', 'invergis' ) ),
			)
		);
		?>

		<div class="card-grid card-grid--why">
			<?php foreach ( $invergis_reasons as $invergis_index => $invergis_reason ) : ?>
				<article class="reason-card" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 3 ) * 60 ); ?>">
					<span class="reason-card__icon"><?php invergis_icon( $invergis_reason['icon'], array( 'size' => 24 ) ); ?></span>
					<h3 class="reason-card__title"><?php echo esc_html( $invergis_reason['title'] ); ?></h3>
					<p class="reason-card__text"><?php echo esc_html( $invergis_reason['text'] ); ?></p>
				</article>
			<?php endforeach; ?>
		</div>
	</div>
</section>
