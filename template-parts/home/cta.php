<?php
/**
 * Closing call to action, reused across templates.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_heading = isset( $args['heading'] ) ? $args['heading'] : invergis_mod( 'cta_heading', __( 'Ready to Move Your Technology Forward?', 'invergis' ) );
$invergis_text    = isset( $args['text'] ) ? $args['text'] : invergis_mod( 'cta_text' );

// The site-wide contact CTA is the right ask on almost every page, so it is
// the default; a page whose next step is a different one says so.
$invergis_primary_label = isset( $args['primary_label'] ) ? $args['primary_label'] : invergis_cta_label();
$invergis_primary_url   = isset( $args['primary_url'] ) ? $args['primary_url'] : invergis_cta_url();

$invergis_secondary_label = isset( $args['secondary_label'] ) ? $args['secondary_label'] : __( 'Explore Our Services', 'invergis' );
$invergis_secondary_url   = isset( $args['secondary_url'] ) ? $args['secondary_url'] : invergis_services_url();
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
				if ( $invergis_primary_label ) {
					invergis_button( $invergis_primary_label, $invergis_primary_url, array( 'style' => 'primary' ) );
				}
				if ( $invergis_secondary_label ) {
					invergis_button( $invergis_secondary_label, $invergis_secondary_url, array( 'style' => 'ghost' ) );
				}
				?>
			</div>
		</div>
	</div>
</section>
