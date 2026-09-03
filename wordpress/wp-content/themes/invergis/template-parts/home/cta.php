<?php
/**
 * Closing call to action, reused across templates.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_heading = isset( $args['heading'] ) ? $args['heading'] : invergis_mod( 'cta_heading', __( 'Ready to Move Your Technology Forward?', 'invergis' ) );
$invergis_text    = isset( $args['text'] ) ? $args['text'] : invergis_mod( 'cta_text' );
?>
<section class="section section--cta">
	<div class="container">
		<div class="cta-band" data-reveal>
			<div class="cta-band__content">
				<h2 class="cta-band__heading"><?php echo esc_html( $invergis_heading ); ?></h2>
				<?php if ( $invergis_text ) : ?>
					<p class="cta-band__text"><?php echo esc_html( $invergis_text ); ?></p>
				<?php endif; ?>
			</div>

			<div class="cta-band__actions">
				<?php
				invergis_button( invergis_cta_label(), invergis_cta_url(), array( 'style' => 'primary' ) );
				invergis_button( __( 'Explore Our Services', 'invergis' ), invergis_services_url(), array( 'style' => 'ghost' ) );
				?>
			</div>
		</div>
	</div>
</section>
