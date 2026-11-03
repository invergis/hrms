<?php
/**
 * Homepage hero.
 *
 * The visual is a hand-built SVG rather than stock photography: an abstract
 * network of nodes, data streams and a cloud edge that reads as enterprise
 * architecture, weighs a few kilobytes and stays crisp at any density.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_hero_title = invergis_mod( 'hero_title', __( 'Transforming Businesses Through Technology, Innovation & Intelligence', 'invergis' ) );
$invergis_hero_text  = invergis_mod( 'hero_text', __( 'We help organizations accelerate digital transformation through AI, cloud, data, digital engineering, enterprise solutions, and technology consulting.', 'invergis' ) );
$invergis_eyebrow    = invergis_mod( 'hero_eyebrow', __( 'Enterprise Technology Partner', 'invergis' ) );
?>
<section class="hero" aria-labelledby="hero-title">
	<div class="hero__backdrop" aria-hidden="true"></div>

	<div class="container hero__inner">
		<div class="hero__content">
			<?php if ( $invergis_eyebrow ) : ?>
				<p class="hero__eyebrow"><span class="hero__pulse" aria-hidden="true"></span><?php echo esc_html( $invergis_eyebrow ); ?></p>
			<?php endif; ?>

			<h1 class="hero__title" id="hero-title"><?php echo esc_html( $invergis_hero_title ); ?></h1>

			<p class="hero__lead"><?php echo esc_html( $invergis_hero_text ); ?></p>

			<div class="hero__actions">
				<?php
				invergis_button( __( 'Explore Our Services', 'invergis' ), invergis_services_url(), array( 'style' => 'primary' ) );
				invergis_button( invergis_cta_label(), invergis_cta_url(), array( 'style' => 'ghost' ) );
				?>
			</div>

			<?php
			// The row of service links under the buttons. Off by default: the
			// nav already reaches every service, and the hero reads harder with
			// a second set of links competing with its own calls to action.
			$invergis_pillars = invergis_mod( 'show_hero_pillars' )
				? array_slice( invergis_get_services(), 0, 4 )
				: array();

			if ( $invergis_pillars ) :
				?>
				<ul class="hero__pillars">
					<?php foreach ( $invergis_pillars as $invergis_pillar ) : ?>
						<li>
							<a href="<?php echo esc_url( $invergis_pillar['url'] ); ?>">
								<?php invergis_icon( $invergis_pillar['icon'], array( 'size' => 18 ) ); ?>
								<span><?php echo esc_html( $invergis_pillar['menu_title'] ); ?></span>
							</a>
						</li>
					<?php endforeach; ?>
				</ul>
			<?php endif; ?>
		</div>

		<div class="hero__visual" aria-hidden="true">
			<svg class="hero__svg" viewBox="0 0 520 480" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
				<defs>
					<linearGradient id="iv-hero-line" x1="0" y1="0" x2="520" y2="480" gradientUnits="userSpaceOnUse">
						<stop stop-color="#4FA3DB" stop-opacity=".9"/>
						<stop offset="1" stop-color="#0E65A7" stop-opacity=".25"/>
					</linearGradient>
					<linearGradient id="iv-hero-fill" x1="260" y1="40" x2="260" y2="440" gradientUnits="userSpaceOnUse">
						<stop stop-color="#4FA3DB" stop-opacity=".22"/>
						<stop offset="1" stop-color="#0E65A7" stop-opacity="0"/>
					</linearGradient>
					<radialGradient id="iv-hero-glow" cx="0" cy="0" r="1" gradientTransform="translate(260 230) scale(230)" gradientUnits="userSpaceOnUse">
						<stop stop-color="#4FA3DB" stop-opacity=".28"/>
						<stop offset="1" stop-color="#071F3D" stop-opacity="0"/>
					</radialGradient>
				</defs>

				<circle cx="260" cy="230" r="230" fill="url(#iv-hero-glow)"/>

				<!-- Concentric architecture rings -->
				<circle cx="260" cy="230" r="190" stroke="#1E4E75" stroke-opacity=".5"/>
				<circle cx="260" cy="230" r="140" stroke="#1E4E75" stroke-opacity=".4"/>
				<circle cx="260" cy="230" r="90" stroke="#1E4E75" stroke-opacity=".3"/>

				<!-- Connections -->
				<g stroke="url(#iv-hero-line)" stroke-width="1.25">
					<path d="M260 40 L120 150 L150 340 L260 420 L380 330 L400 150 Z"/>
					<path d="M260 40 L260 230 M120 150 L260 230 M150 340 L260 230 M260 420 L260 230 M380 330 L260 230 M400 150 L260 230"/>
					<path d="M120 150 L400 150 M150 340 L380 330"/>
				</g>

				<path d="M260 40 L120 150 L150 340 L260 420 L380 330 L400 150 Z" fill="url(#iv-hero-fill)"/>

				<!-- Data streams -->
				<g stroke="#4FA3DB" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round" class="hero__streams">
					<path d="M40 300 H150" stroke-dasharray="6 10"/>
					<path d="M20 340 H150" stroke-dasharray="4 12"/>
					<path d="M370 130 H500" stroke-dasharray="6 10"/>
					<path d="M380 170 H480" stroke-dasharray="4 12"/>
				</g>

				<!-- Cloud edge -->
				<g class="hero__cloud">
					<path d="M405 78a26 26 0 0 1 51-6 20 20 0 0 1-4 39h-44a17 17 0 0 1-3-33z" fill="#0B2239" stroke="#2C6B99" stroke-width="1.25"/>
					<path d="M430 96v18M422 106l8-8 8 8" stroke="#4FA3DB" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
				</g>

				<!-- Nodes -->
				<g class="hero__nodes">
					<circle cx="260" cy="230" r="26" fill="#0E65A7"/>
					<circle cx="260" cy="230" r="38" stroke="#4FA3DB" stroke-opacity=".55"/>
					<path d="M250 222h20v16h-20z" stroke="#BFE0F5" stroke-width="1.4"/>
					<path d="M255 218v-6M265 218v-6M255 248v-6M265 248v-6M246 226h-6M246 234h-6M280 226h-6M280 234h-6" stroke="#BFE0F5" stroke-width="1.4" stroke-linecap="round"/>

					<circle cx="260" cy="40" r="9" fill="#4FA3DB"/>
					<circle cx="120" cy="150" r="7" fill="#2C87C4"/>
					<circle cx="400" cy="150" r="7" fill="#2C87C4"/>
					<circle cx="150" cy="340" r="7" fill="#2C87C4"/>
					<circle cx="380" cy="330" r="7" fill="#2C87C4"/>
					<circle cx="260" cy="420" r="9" fill="#4FA3DB"/>
				</g>

				<!-- Analytics card -->
				<g class="hero__card">
					<rect x="46" y="360" width="150" height="84" rx="10" fill="#0B2239" stroke="#1E4E75"/>
					<path d="M62 424l24-26 20 16 30-38 24 18" stroke="#4FA3DB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
					<rect x="62" y="376" width="52" height="6" rx="3" fill="#1E4E75"/>
					<rect x="122" y="376" width="30" height="6" rx="3" fill="#14375A"/>
				</g>
			</svg>
		</div>
	</div>
</section>
