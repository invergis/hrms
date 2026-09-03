<?php
/**
 * Header branding: logo or wordmark.
 *
 * A second, inverted logo can be supplied for the transparent-over-hero state;
 * when it is absent the standard logo is used and CSS keeps it legible.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_dark_logo = invergis_mod( 'logo_dark', '' );
?>
<div class="site-branding">
	<?php if ( has_custom_logo() ) : ?>
		<a class="site-branding__link" href="<?php echo esc_url( home_url( '/' ) ); ?>" rel="home">
			<?php
			$invergis_logo_id = (int) get_theme_mod( 'custom_logo' );
			echo wp_get_attachment_image(
				$invergis_logo_id,
				'full',
				false,
				array(
					'class'         => 'site-branding__logo site-branding__logo--default',
					'alt'           => esc_attr( get_bloginfo( 'name' ) ),
					'fetchpriority' => 'high',
				)
			);
			?>

			<?php if ( $invergis_dark_logo ) : ?>
				<img
					class="site-branding__logo site-branding__logo--inverted"
					src="<?php echo esc_url( $invergis_dark_logo ); ?>"
					alt=""
					aria-hidden="true"
				>
			<?php endif; ?>
		</a>
	<?php else : ?>
		<a class="site-branding__wordmark" href="<?php echo esc_url( home_url( '/' ) ); ?>" rel="home">
			<span class="site-branding__mark" aria-hidden="true">
				<svg width="32" height="32" viewBox="0 0 32 32" fill="none" focusable="false">
					<rect width="32" height="32" rx="7" fill="currentColor" opacity=".12"/>
					<path d="M9 22V10m7 12V10m7 12V10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
					<path d="M9 13.5h14M9 18.5h14" stroke="currentColor" stroke-width="1.2" opacity=".5"/>
				</svg>
			</span>
			<span class="site-branding__name"><?php bloginfo( 'name' ); ?></span>
		</a>
	<?php endif; ?>
</div>
