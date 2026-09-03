<?php
/**
 * Dark AI feature section.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_ai = invergis_get_record( 'artificial-intelligence', 'service' );

if ( ! $invergis_ai ) {
	foreach ( invergis_get_services() as $invergis_service ) {
		if ( ! empty( $invergis_service['featured'] ) ) {
			$invergis_ai = $invergis_service;
			break;
		}
	}
}

$invergis_ai_capabilities = $invergis_ai
	? array_slice( $invergis_ai['capabilities'], 0, 6 )
	: array( 'Generative AI', 'LLMs', 'Machine Learning', 'AI Automation', 'Intelligent Assistants', 'Predictive Analytics' );
?>
<section class="section section--dark section--ai">
	<div class="section__grid" aria-hidden="true"></div>

	<div class="container section-ai">
		<div class="section-ai__content" data-reveal>
			<p class="section-header__eyebrow"><?php esc_html_e( 'AI & Generative AI', 'invergis' ); ?></p>
			<h2 class="section-ai__heading"><?php echo esc_html( invergis_mod( 'ai_heading', __( "Build What's Next With AI", 'invergis' ) ) ); ?></h2>
			<p class="section-ai__text"><?php echo esc_html( invergis_mod( 'ai_text' ) ); ?></p>

			<div class="section-ai__actions">
				<?php
				invergis_button(
					__( 'Explore AI & Generative AI', 'invergis' ),
					$invergis_ai ? $invergis_ai['url'] : invergis_services_url(),
					array( 'style' => 'primary' )
				);
				?>
			</div>
		</div>

		<ul class="section-ai__list" data-reveal>
			<?php foreach ( $invergis_ai_capabilities as $invergis_capability ) : ?>
				<li class="section-ai__item">
					<?php invergis_icon( 'check', array( 'size' => 18 ) ); ?>
					<span><?php echo esc_html( $invergis_capability ); ?></span>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
