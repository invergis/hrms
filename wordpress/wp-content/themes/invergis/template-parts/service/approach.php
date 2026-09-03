<?php
/**
 * The delivery approach, reused on service and industry pages.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_steps = invergis_default_approach();
?>
<section class="section section--approach">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'How We Work', 'invergis' ),
				'heading' => __( 'Our Approach', 'invergis' ),
			)
		);
		?>

		<ol class="approach" data-approach>
			<?php foreach ( $invergis_steps as $invergis_index => $invergis_step ) : ?>
				<li class="approach__step<?php echo 0 === $invergis_index ? ' is-active' : ''; ?>" data-approach-step data-reveal data-reveal-delay="<?php echo esc_attr( $invergis_index * 70 ); ?>">
					<button type="button" class="approach__trigger" aria-expanded="<?php echo 0 === $invergis_index ? 'true' : 'false'; ?>" aria-controls="service-approach-<?php echo esc_attr( $invergis_index ); ?>">
						<span class="approach__number"><?php echo esc_html( $invergis_step['number'] ); ?></span>
						<span class="approach__title"><?php echo esc_html( $invergis_step['title'] ); ?></span>
					</button>

					<div class="approach__body" id="service-approach-<?php echo esc_attr( $invergis_index ); ?>">
						<p><?php echo esc_html( $invergis_step['text'] ); ?></p>
					</div>
				</li>
			<?php endforeach; ?>
		</ol>
	</div>
</section>
