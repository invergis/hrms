<?php
/**
 * Dark AI feature section.
 *
 * Three zones across the row: the copy, the illustration and a bordered grid
 * of the capabilities the AI service lists. The grid is built from the service
 * record's own capability strings, so editing that record edits this section.
 * Icons come from invergis_capability_icon(), the same resolver the service
 * page's capability cards use — assigned per service where there is an
 * assignment, keyword-matched where there is not — so a capability shows the
 * same mark wherever it appears.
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
	: array(
		__( 'AI Strategy & Consulting', 'invergis' ),
		__( 'Generative AI', 'invergis' ),
		__( 'Large Language Models', 'invergis' ),
		__( 'Machine Learning', 'invergis' ),
		__( 'Natural Language Processing', 'invergis' ),
		__( 'AI Automation', 'invergis' ),
	);

// The grid is two columns of three, so a short list leaves holes rather than a
// ragged last row. Anything under four reads better as a single column.
$invergis_ai_columns = count( $invergis_ai_capabilities ) < 4 ? 1 : 2;

// A pipe in the heading marks where the accent colour takes over, so an editor
// controls the break rather than the theme guessing at a word count.
$invergis_ai_heading = array_map( 'trim', explode( '|', (string) invergis_mod( 'ai_heading' ), 2 ) );

$invergis_ai_image = (string) invergis_mod( 'ai_image' );
?>
<section class="section section--dark section--ai">
	<div class="section-ai__waves" aria-hidden="true">
		<svg viewBox="0 0 1440 560" preserveAspectRatio="none" fill="none" focusable="false">
			<path d="M0 352c214 88 430 104 648 48s430-72 792-16v176H0z" fill="#0C3461"/>
			<path d="M0 300c230 104 462 118 690 54s460-78 750-14" stroke="#2E7CC4" stroke-opacity=".35"/>
		</svg>
	</div>

	<div class="container section-ai">
		<div class="section-ai__content" data-reveal>
			<p class="section-ai__eyebrow"><?php esc_html_e( 'AI & Generative AI', 'invergis' ); ?></p>

			<h2 class="section-ai__heading">
				<?php echo esc_html( $invergis_ai_heading[0] ); ?>
				<?php if ( isset( $invergis_ai_heading[1] ) && '' !== $invergis_ai_heading[1] ) : ?>
					<span class="section-ai__accent"><?php echo esc_html( $invergis_ai_heading[1] ); ?></span>
				<?php endif; ?>
			</h2>

			<p class="section-ai__text"><?php echo esc_html( invergis_mod( 'ai_text' ) ); ?></p>

			<div class="section-ai__actions">
				<?php
				invergis_button(
					__( 'Explore AI & Generative AI', 'invergis' ),
					$invergis_ai ? $invergis_ai['url'] : invergis_services_url(),
					array(
						'style' => 'primary',
						'class' => 'section-ai__btn',
					)
				);
				?>
			</div>
		</div>

		<?php if ( $invergis_ai_image ) : ?>
			<div class="section-ai__visual">
				<img
					class="section-ai__art"
					src="<?php echo esc_url( $invergis_ai_image ); ?>"
					alt="<?php esc_attr_e( 'An AI processor at the centre of a platform, linked out to cloud, servers, data, analytics, code and automation.', 'invergis' ); ?>"
					width="620" height="620" loading="lazy" decoding="async">
			</div>
		<?php endif; ?>

		<ul class="section-ai__grid" data-reveal data-columns="<?php echo esc_attr( $invergis_ai_columns ); ?>">
			<?php
			foreach ( $invergis_ai_capabilities as $invergis_index => $invergis_capability ) :
				// The design lifts one cell out of the grid so the block reads
				// as a surface rather than a table. It is the fifth, as drawn.
				$invergis_lifted = ( 4 === $invergis_index ) ? ' is-lifted' : '';
				?>
				<li class="section-ai__tile<?php echo esc_attr( $invergis_lifted ); ?>">
					<span class="section-ai__tile-icon">
						<?php
						invergis_icon(
							invergis_capability_icon(
								$invergis_capability,
								$invergis_ai ? $invergis_ai['icon'] : 'ai',
								$invergis_ai ? $invergis_ai['slug'] : 'artificial-intelligence'
							),
							array( 'size' => 26 )
						);
						?>
					</span>
					<span class="section-ai__tile-label"><?php echo esc_html( $invergis_capability ); ?></span>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
