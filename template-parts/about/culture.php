<?php
/**
 * Work culture — how the team actually operates, and the way into careers.
 *
 * @package Invergis
 *
 * @var array $args link (whether to show the "See open positions" link).
 */

defined( 'ABSPATH' ) || exit;

$invergis_culture = invergis_default_culture();

if ( ! $invergis_culture ) {
	return;
}

$invergis_careers = get_page_by_path( 'careers' );
$invergis_url     = $invergis_careers ? get_permalink( $invergis_careers ) : (string) get_post_type_archive_link( 'job' );

// On its own page the hero already carries this link, a few hundred pixels
// above; saying it twice in one screen is noise, not emphasis.
$invergis_show_link = isset( $args['link'] ) ? (bool) $args['link'] : true;

// Only beside a stacked header: the split layout spreads the copy against the
// jobs link across the full width, and has no slack left to put a drawing in.
$invergis_image = $invergis_show_link ? '' : (string) invergis_mod( 'about_culture_image' );
?>
<section class="section section--muted section--culture" id="culture">
	<div class="container">
		<div class="head-row">
			<?php
			invergis_section_header(
				array(
					'eyebrow'     => __( 'Work Culture', 'invergis' ),
					'heading'     => invergis_mod( 'about_culture_heading' ),
					'text'        => __( 'We are a consultancy, so the work is demanding by nature. What we control is whether it is also sustainable, well-argued and worth doing.', 'invergis' ),
					'layout'      => $invergis_show_link ? 'split' : '',
					'link_label'  => $invergis_show_link ? __( 'See open positions', 'invergis' ) : '',
					'link_url'    => $invergis_url ? $invergis_url : home_url( '/careers/' ),
					// `outline` is the dark-section pill — white on white here. The
					// light-background equivalent is `secondary`.
					'link_style'  => 'secondary',
				)
			);
			?>

			<?php if ( $invergis_image ) : ?>
				<figure class="head-row__media" data-reveal>
					<img src="<?php echo esc_url( $invergis_image ); ?>" alt="" loading="lazy" decoding="async">
				</figure>
			<?php endif; ?>
		</div>

		<div class="card-grid card-grid--why">
			<?php foreach ( $invergis_culture as $invergis_index => $invergis_item ) : ?>
				<article class="reason-card" data-reveal data-reveal-delay="<?php echo esc_attr( ( $invergis_index % 3 ) * 60 ); ?>">
					<span class="reason-card__icon" aria-hidden="true"><?php invergis_icon( $invergis_item['icon'], array( 'size' => 24 ) ); ?></span>
					<h3 class="reason-card__title"><?php echo esc_html( $invergis_item['title'] ); ?></h3>
					<p class="reason-card__text"><?php echo esc_html( $invergis_item['text'] ); ?></p>
				</article>
			<?php endforeach; ?>
		</div>
	</div>
</section>
