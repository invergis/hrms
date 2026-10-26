<?php
/**
 * Industries served, shown on service pages.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_service    = isset( $args['service'] ) ? $args['service'] : null;
$invergis_industries = invergis_get_industries();

// A service can name the industries it serves; otherwise every industry shows.
if ( $invergis_service && ! empty( $invergis_service['industries'] ) ) {
	$invergis_chosen = array_map( 'sanitize_title', $invergis_service['industries'] );
	$invergis_subset = array();

	foreach ( $invergis_industries as $invergis_candidate ) {
		if ( in_array( $invergis_candidate['slug'], $invergis_chosen, true ) ) {
			$invergis_subset[] = $invergis_candidate;
		}
	}

	if ( $invergis_subset ) {
		$invergis_industries = $invergis_subset;
	}
}

if ( ! $invergis_industries ) {
	return;
}
?>
<section class="section section--industries">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow'    => __( 'Industries', 'invergis' ),
				'heading'    => __( 'Industries we serve', 'invergis' ),
				'link_label' => __( 'All industries', 'invergis' ),
				'link_url'   => get_post_type_archive_link( 'industry' ),
				// This band has always been navy; its header was never told,
				// so the heading was rendering navy on navy at 1.05:1.
				'invert'     => true,
			)
		);
		?>

		<ul class="pill-list" data-reveal>
			<?php foreach ( $invergis_industries as $invergis_industry ) : ?>
				<li>
					<a class="pill" href="<?php echo esc_url( $invergis_industry['url'] ); ?>">
						<?php invergis_icon( $invergis_industry['icon'], array( 'size' => 18 ) ); ?>
						<span><?php echo esc_html( $invergis_industry['title'] ); ?></span>
					</a>
				</li>
			<?php endforeach; ?>
		</ul>
	</div>
</section>
