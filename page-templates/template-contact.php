<?php
/**
 * Template Name: Contact
 * Template Post Type: page
 *
 * The contact page: hero, inquiry form, direct contact details and offices.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();

	// A page assembled in Elementor is the whole page: the builder's canvas
	// replaces this template's own sections rather than being squeezed into the
	// column they leave for editor content.
	if ( invergis_page_built_with_elementor( get_the_ID() ) ) {
		the_content();
		get_footer();
		return;
	}

	invergis_page_hero(
		array(
			'eyebrow'       => __( 'Contact Us', 'invergis' ),
			'title'         => get_the_title() ? get_the_title() : __( "Let's Start a Conversation", 'invergis' ),
			'text'          => has_excerpt()
				? get_the_excerpt()
				: __( 'Have a technology challenge, transformation initiative, or project in mind? Our team is ready to help.', 'invergis' ),
			'primary_label' => '',
		)
	);
	?>

	<section class="section">
		<div class="container contact-layout">
			<div class="contact-layout__intro" data-reveal>
				<?php if ( trim( wp_strip_all_tags( get_the_content() ) ) ) : ?>
					<div class="entry-content"><?php the_content(); ?></div>
				<?php endif; ?>

				<ul class="contact-layout__details">
					<?php
					$invergis_email   = invergis_mod( 'email', '' );
					$invergis_phone   = invergis_mod( 'phone', '' );
					$invergis_offices = invergis_offices();
					?>

					<?php if ( $invergis_email ) : ?>
						<li>
							<?php invergis_icon( 'mail', array( 'size' => 20 ) ); ?>
							<div>
								<p class="contact-layout__label"><?php esc_html_e( 'Email', 'invergis' ); ?></p>
								<a href="mailto:<?php echo esc_attr( $invergis_email ); ?>"><?php echo esc_html( $invergis_email ); ?></a>
							</div>
						</li>
					<?php endif; ?>

					<?php if ( $invergis_phone ) : ?>
						<li>
							<?php invergis_icon( 'phone', array( 'size' => 20 ) ); ?>
							<div>
								<p class="contact-layout__label"><?php esc_html_e( 'Phone', 'invergis' ); ?></p>
								<a href="tel:<?php echo esc_attr( preg_replace( '/[^0-9+]/', '', $invergis_phone ) ); ?>"><?php echo esc_html( $invergis_phone ); ?></a>
							</div>
						</li>
					<?php endif; ?>

					<?php foreach ( $invergis_offices as $invergis_office ) : ?>
						<li>
							<?php invergis_icon( 'pin', array( 'size' => 20 ) ); ?>
							<div>
								<p class="contact-layout__label">
									<?php echo esc_html( $invergis_office['label'] ? $invergis_office['label'] : __( 'Office', 'invergis' ) ); ?>
								</p>
								<address><?php echo wp_kses( nl2br( esc_html( $invergis_office['address'] ) ), array( 'br' => array() ) ); ?></address>
							</div>
						</li>
					<?php endforeach; ?>

					<li>
						<?php invergis_icon( 'clock', array( 'size' => 20 ) ); ?>
						<div>
							<p class="contact-layout__label"><?php esc_html_e( 'Response time', 'invergis' ); ?></p>
							<p><?php esc_html_e( 'One business day, from a consultant rather than an auto-reply.', 'invergis' ); ?></p>
						</div>
					</li>
				</ul>

				<?php invergis_social_links( 'social-links--contact' ); ?>
			</div>

			<div class="contact-layout__form" data-reveal>
				<?php
				invergis_contact_form(
					array(
						'heading' => __( 'Tell us about your initiative', 'invergis' ),
						'text'    => __( 'The more context you give us, the more useful our first response will be.', 'invergis' ),
					)
				);
				?>
			</div>
		</div>
	</section>

	<?php
	/*
	 * Reassurance under the form rather than above it: someone on this page is
	 * about to write to us, and nothing should push the form down. There is no
	 * CTA band here because the form is the ask, so this closes the page.
	 */
	get_template_part( 'template-parts/home/why' );

endwhile;

get_footer();
