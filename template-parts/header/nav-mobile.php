<?php
/**
 * The mobile navigation drawer.
 *
 * Uses the accordion pattern rather than the desktop mega menu: the same
 * service records, presented as nested disclosures.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;
?>
<div class="mobile-nav" id="mobile-nav" data-mobile-nav hidden>
	<nav class="mobile-nav__inner" aria-label="<?php esc_attr_e( 'Mobile', 'invergis' ); ?>">
		<?php
		wp_nav_menu(
			array(
				'theme_location' => 'primary',
				'container'      => false,
				'menu_class'     => 'mobile-nav__list',
				'menu_id'        => 'invergis-mobile-menu',
				'depth'          => 3,
				'walker'         => new Invergis_Mobile_Nav_Walker(),
				'fallback_cb'    => 'invergis_mobile_menu_fallback',
			)
		);
		?>

		<?php
		// The footer holds the button, the contact lines and the social row —
		// each of which can be switched off or left unset. Buffer them and only
		// emit the wrapper if something came out, so an empty drawer does not
		// end on a stray element.
		ob_start();

		// The drawer's button follows the header's: turning it off in the
		// Customizer removes it from both, not just the desktop bar.
		if ( invergis_mod( 'header_cta', false ) ) {
			invergis_button(
				invergis_cta_label(),
				invergis_cta_url(),
				array(
					'style' => 'primary',
					'class' => 'mobile-nav__cta',
				)
			);
		}

		$invergis_phone = invergis_mod( 'phone', '' );
		$invergis_email = invergis_mod( 'email', '' );
		?>

		<?php if ( $invergis_phone || $invergis_email ) : ?>
			<ul class="mobile-nav__contact">
				<?php if ( $invergis_phone ) : ?>
					<li>
						<?php invergis_icon( 'phone', array( 'size' => 18 ) ); ?>
						<a href="tel:<?php echo esc_attr( preg_replace( '/[^0-9+]/', '', $invergis_phone ) ); ?>"><?php echo esc_html( $invergis_phone ); ?></a>
					</li>
				<?php endif; ?>

				<?php if ( $invergis_email ) : ?>
					<li>
						<?php invergis_icon( 'mail', array( 'size' => 18 ) ); ?>
						<a href="mailto:<?php echo esc_attr( $invergis_email ); ?>"><?php echo esc_html( $invergis_email ); ?></a>
					</li>
				<?php endif; ?>
			</ul>
		<?php endif; ?>

		<?php
		invergis_social_links( 'social-links--mobile' );

		$invergis_footer = trim( (string) ob_get_clean() );

		if ( $invergis_footer ) {
			echo '<div class="mobile-nav__footer">' . $invergis_footer . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped as it was buffered.
		}
		?>
	</nav>
</div>
