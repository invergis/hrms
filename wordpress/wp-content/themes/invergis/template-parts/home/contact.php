<?php
/**
 * Homepage contact block.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_phone   = invergis_mod( 'phone', '' );
$invergis_email   = invergis_mod( 'email', '' );
$invergis_offices = invergis_offices();
?>
<section class="section section--contact" id="contact">
	<div class="container contact-layout">
		<div class="contact-layout__intro" data-reveal>
			<p class="section-header__eyebrow"><?php esc_html_e( 'Contact', 'invergis' ); ?></p>
			<h2 class="contact-layout__heading"><?php echo esc_html( invergis_mod( 'footer_cta_heading', __( 'Start a conversation', 'invergis' ) ) ); ?></h2>
			<p class="contact-layout__text">
				<?php esc_html_e( 'Have a technology challenge, transformation initiative, or project in mind? Our team is ready to help.', 'invergis' ); ?>
			</p>

			<ul class="contact-layout__details">
				<?php if ( $invergis_email ) : ?>
					<li>
						<?php invergis_icon( 'mail', array( 'size' => 20 ) ); ?>
						<a href="mailto:<?php echo esc_attr( $invergis_email ); ?>"><?php echo esc_html( $invergis_email ); ?></a>
					</li>
				<?php endif; ?>

				<?php if ( $invergis_phone ) : ?>
					<li>
						<?php invergis_icon( 'phone', array( 'size' => 20 ) ); ?>
						<a href="tel:<?php echo esc_attr( preg_replace( '/[^0-9+]/', '', $invergis_phone ) ); ?>"><?php echo esc_html( $invergis_phone ); ?></a>
					</li>
				<?php endif; ?>

				<?php foreach ( $invergis_offices as $invergis_office ) : ?>
					<li>
						<?php invergis_icon( 'pin', array( 'size' => 20 ) ); ?>
						<address>
							<?php if ( $invergis_office['label'] ) : ?>
								<b class="contact-layout__office"><?php echo esc_html( $invergis_office['label'] ); ?></b>
							<?php endif; ?>
							<?php echo wp_kses( nl2br( esc_html( $invergis_office['address'] ) ), array( 'br' => array() ) ); ?>
						</address>
					</li>
				<?php endforeach; ?>
			</ul>
		</div>

		<div class="contact-layout__form" data-reveal>
			<?php invergis_contact_form( array( 'compact' => true ) ); ?>
		</div>
	</div>
</section>
