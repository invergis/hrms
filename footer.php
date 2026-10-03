<?php
/**
 * The site footer.
 *
 * Service and industry columns are generated from the same records the mega
 * menu uses, so they never fall out of step; the remaining columns come from
 * assignable menu locations.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

$invergis_year      = (int) current_time( 'Y' );
$invergis_copyright = str_replace(
	array( '%year%', '%company%' ),
	array( $invergis_year, invergis_company_name() ),
	invergis_mod( 'footer_copyright', __( '© %year% %company%. All Rights Reserved.', 'invergis' ) )
);
?>
</main><!-- #main -->

<footer class="site-footer" id="colophon">
	<div class="container">

		<div class="site-footer__top">
			<div class="site-footer__brand">
				<?php if ( has_custom_logo() ) : ?>
					<a class="site-footer__logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" rel="home">
						<?php
						$invergis_footer_logo = invergis_mod( 'logo_dark', '' );
						if ( $invergis_footer_logo ) {
							printf(
								'<img src="%1$s" alt="%2$s" loading="lazy" decoding="async">',
								esc_url( $invergis_footer_logo ),
								esc_attr( get_bloginfo( 'name' ) )
							);
						} else {
							echo wp_get_attachment_image(
								(int) get_theme_mod( 'custom_logo' ),
								'full',
								false,
								array(
									'alt'      => esc_attr( get_bloginfo( 'name' ) ),
									'loading'  => 'lazy',
									'decoding' => 'async',
								)
							);
						}
						?>
					</a>
				<?php else : ?>
					<a class="site-footer__wordmark" href="<?php echo esc_url( home_url( '/' ) ); ?>" rel="home"><?php bloginfo( 'name' ); ?></a>
				<?php endif; ?>

				<p class="site-footer__summary"><?php echo esc_html( invergis_mod( 'company_summary' ) ); ?></p>

				<?php
				$invergis_phone   = invergis_mod( 'phone', '' );
				$invergis_email   = invergis_mod( 'email', '' );
				$invergis_offices = invergis_offices();
				?>

				<?php if ( $invergis_phone || $invergis_email || $invergis_offices ) : ?>
					<ul class="site-footer__contact">
						<?php foreach ( $invergis_offices as $invergis_office ) : ?>
							<li>
								<?php invergis_icon( 'pin', array( 'size' => 18 ) ); ?>
								<address>
									<?php if ( $invergis_office['label'] ) : ?>
										<b class="site-footer__office"><?php echo esc_html( $invergis_office['label'] ); ?></b>
									<?php endif; ?>
									<?php echo wp_kses( nl2br( esc_html( $invergis_office['address'] ) ), array( 'br' => array() ) ); ?>
								</address>
							</li>
						<?php endforeach; ?>

						<?php if ( $invergis_phone ) : ?>
							<li>
								<?php invergis_icon( 'phone', array( 'size' => 18 ) ); ?>
								<a href="tel:<?php echo esc_attr( preg_replace( '/[^0-9+]/', '', $invergis_phone ) ); ?>"><?php echo esc_html( $invergis_phone ); ?></a>
							</li>
						<?php endif; ?>

						<?php if ( $invergis_email ) : ?>
							<li>
								<?php invergis_icon( 'mail', array( 'size' => 18 ) ); ?>
								<a href="mailto:<?php echo esc_attr( $invergis_email ); ?>"><?php echo esc_html( $invergis_email ); ?></a>
							</li>
						<?php endif; ?>
					</ul>
				<?php endif; ?>

				<?php invergis_social_links( 'social-links--footer' ); ?>
			</div>

			<div class="site-footer__columns">
				<?php
				get_template_part(
					'template-parts/footer/column',
					null,
					array(
						'title'    => __( 'Company', 'invergis' ),
						'location' => 'footer_company',
						'fallback' => array_values(
							array_filter(
								array(
									array( 'label' => __( 'About Us', 'invergis' ), 'url' => home_url( '/about/' ) ),
									array( 'label' => __( 'Our Approach', 'invergis' ), 'url' => invergis_about_subpage_url( 'our-approach' ) ),
									array( 'label' => __( 'Work Culture', 'invergis' ), 'url' => invergis_about_subpage_url( 'work-culture' ) ),
									array( 'label' => __( 'Careers', 'invergis' ), 'url' => get_post_type_archive_link( 'job' ) ),
									array( 'label' => __( 'Contact Us', 'invergis' ), 'url' => invergis_cta_url() ),
								),
								// A page that does not exist gets no dead link.
								static function ( $invergis_link ) {
									return ! empty( $invergis_link['url'] );
								}
							)
						),
					)
				);

				$invergis_service_links = array();
				foreach ( invergis_get_services() as $invergis_service ) {
					$invergis_service_links[] = array(
						'label' => $invergis_service['menu_title'],
						'url'   => $invergis_service['url'],
					);
				}

				get_template_part(
					'template-parts/footer/column',
					null,
					array(
						'title'    => __( 'Services', 'invergis' ),
						'location' => 'footer_services',
						'fallback' => $invergis_service_links,
					)
				);

				$invergis_industry_links = array();
				foreach ( invergis_get_industries() as $invergis_industry ) {
					$invergis_industry_links[] = array(
						'label' => $invergis_industry['menu_title'],
						'url'   => $invergis_industry['url'],
					);
				}

				get_template_part(
					'template-parts/footer/column',
					null,
					array(
						'title'    => __( 'Industries', 'invergis' ),
						'location' => 'footer_industries',
						'fallback' => $invergis_industry_links,
					)
				);

				get_template_part(
					'template-parts/footer/column',
					null,
					array(
						'title'    => __( 'Resources', 'invergis' ),
						'location' => 'footer_resources',
						'fallback' => array(
							array( 'label' => __( 'Insights', 'invergis' ), 'url' => get_post_type_archive_link( 'insight' ) ),
							array( 'label' => __( 'Case Studies', 'invergis' ), 'url' => get_post_type_archive_link( 'case_study' ) ),
							array( 'label' => __( 'Whitepapers', 'invergis' ), 'url' => get_post_type_archive_link( 'whitepaper' ) ),
						),
					)
				);
				?>
			</div>
		</div>

		<?php if ( is_active_sidebar( 'footer-extra' ) ) : ?>
			<div class="site-footer__widgets">
				<?php dynamic_sidebar( 'footer-extra' ); ?>
			</div>
		<?php endif; ?>

		<div class="site-footer__bottom">
			<p class="site-footer__copyright"><?php echo esc_html( $invergis_copyright ); ?></p>

			<?php
			if ( has_nav_menu( 'legal' ) ) {
				wp_nav_menu(
					array(
						'theme_location' => 'legal',
						'container'      => 'nav',
						'container_class'=> 'site-footer__legal',
						'container_aria_label' => __( 'Legal', 'invergis' ),
						'menu_class'     => 'site-footer__legal-list',
						'depth'          => 1,
					)
				);
			} else {
				?>
				<nav class="site-footer__legal" aria-label="<?php esc_attr_e( 'Legal', 'invergis' ); ?>">
					<ul class="site-footer__legal-list">
						<?php
						$invergis_privacy = get_privacy_policy_url();
						if ( $invergis_privacy ) :
							?>
							<li><a href="<?php echo esc_url( $invergis_privacy ); ?>"><?php esc_html_e( 'Privacy Policy', 'invergis' ); ?></a></li>
						<?php endif; ?>
						<li><a href="<?php echo esc_url( home_url( '/terms-of-use/' ) ); ?>"><?php esc_html_e( 'Terms of Use', 'invergis' ); ?></a></li>
						<li><a href="<?php echo esc_url( home_url( '/cookie-policy/' ) ); ?>"><?php esc_html_e( 'Cookie Policy', 'invergis' ); ?></a></li>
					</ul>
				</nav>
				<?php
			}
			?>
		</div>
	</div>
</footer>

<?php wp_footer(); ?>
</body>
</html>
