<?php
/**
 * Company introduction.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_about = get_page_by_path( 'about' );
$invergis_about_url = $invergis_about ? get_permalink( $invergis_about ) : home_url( '/about/' );
?>
<section class="section section--intro">
	<div class="container section-intro">
		<div class="section-intro__lead" data-reveal>
			<p class="section-header__eyebrow"><?php esc_html_e( 'Who We Are', 'invergis' ); ?></p>
			<h2 class="section-intro__heading"><?php echo esc_html( invergis_mod( 'intro_heading', __( 'Technology That Moves Your Business Forward', 'invergis' ) ) ); ?></h2>
		</div>

		<div class="section-intro__body" data-reveal>
			<p class="section-intro__text"><?php echo esc_html( invergis_mod( 'intro_text' ) ); ?></p>

			<div class="section-intro__actions">
				<?php invergis_button( __( 'Who We Are', 'invergis' ), $invergis_about_url, array( 'style' => 'link' ) ); ?>
			</div>
		</div>
	</div>
</section>
