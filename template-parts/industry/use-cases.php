<?php
/**
 * Industry use cases.
 *
 * @package Invergis
 *
 * @var array $args industry.
 */

defined( 'ABSPATH' ) || exit;

$invergis_industry = isset( $args['industry'] ) ? $args['industry'] : null;

if ( ! $invergis_industry || empty( $invergis_industry['use_cases'] ) ) {
	return;
}
?>
<section class="section section--muted section--use-cases">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'Use Cases', 'invergis' ),
				'heading' => __( 'Representative engagements', 'invergis' ),
			)
		);
		?>

		<ul class="use-case-list">
			<?php foreach ( $invergis_industry['use_cases'] as $invergis_index => $invergis_case ) : ?>
				<li class="use-case-list__item" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 2 ) * 60 ); ?>">
					<span class="use-case-list__icon"><?php invergis_icon( 'check', array( 'size' => 18 ) ); ?></span>
					<p><?php echo esc_html( $invergis_case ); ?></p>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
