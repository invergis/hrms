<?php
/**
 * The way on from About: the two pages that carry how we work.
 *
 * Our Approach and Work Culture used to be sections of this page. They are
 * pages of their own now, so this is the link to them — a visitor reading
 * about the company should not have to go back to the navigation to find out
 * how it works.
 *
 * Each panel only appears if its page does, so the section says nothing on a
 * site where the pages were never created or have since been deleted.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_panels = array();

$invergis_candidates = array(
	array(
		'slug'  => 'our-approach',
		'icon'  => 'transform',
		'title' => __( 'Our Approach', 'invergis' ),
		'text'  => __( 'Five phases, discovery through optimization — what happens inside each one, and what you are left holding at the end of it.', 'invergis' ),
		'link'  => __( 'Read our approach', 'invergis' ),
	),
	array(
		'slug'  => 'work-culture',
		'icon'  => 'partnership',
		'title' => __( 'Work Culture', 'invergis' ),
		'text'  => __( 'How the team actually operates, what we hold each other to, and what that means for the work you would be doing here.', 'invergis' ),
		'link'  => __( 'See how we work', 'invergis' ),
	),
);

foreach ( $invergis_candidates as $invergis_candidate ) {
	$invergis_url = invergis_about_subpage_url( $invergis_candidate['slug'] );

	if ( $invergis_url ) {
		$invergis_candidate['url'] = $invergis_url;
		$invergis_panels[]         = $invergis_candidate;
	}
}

if ( ! $invergis_panels ) {
	return;
}
?>
<section class="section section--more">
	<div class="container">
		<?php
		invergis_section_header(
			array(
				'eyebrow' => __( 'How We Work', 'invergis' ),
				'heading' => __( 'The two things people ask us next', 'invergis' ),
			)
		);
		?>

		<div class="more-grid">
			<?php foreach ( $invergis_panels as $invergis_index => $invergis_panel ) : ?>
				<a
					class="more-card"
					href="<?php echo esc_url( $invergis_panel['url'] ); ?>"
					data-reveal
					data-reveal-delay="<?php echo esc_attr( $invergis_index * 70 ); ?>"
				>
					<span class="more-card__icon" aria-hidden="true"><?php invergis_icon( $invergis_panel['icon'], array( 'size' => 24 ) ); ?></span>
					<h3 class="more-card__title"><?php echo esc_html( $invergis_panel['title'] ); ?></h3>
					<p class="more-card__text"><?php echo esc_html( $invergis_panel['text'] ); ?></p>
					<span class="more-card__link">
						<?php echo esc_html( $invergis_panel['link'] ); ?>
						<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
					</span>
				</a>
			<?php endforeach; ?>
		</div>
	</div>
</section>
