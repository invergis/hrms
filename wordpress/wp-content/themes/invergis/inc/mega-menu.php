<?php
/**
 * The "What We Do" mega menu.
 *
 * One renderer, driven entirely by invergis_get_services(), so the panel, the
 * homepage grid, the footer and the mobile accordion can never drift apart. The
 * markup is built once per request and cached in a static, because the walker
 * asks for it while the header is rendering.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Build the desktop mega-menu panel.
 *
 * @param string $panel_id DOM id used by aria-controls on the trigger.
 * @return string
 */
function invergis_get_mega_menu( $panel_id ) {
	$services = invergis_get_services();

	if ( ! $services ) {
		return '';
	}

	$heading     = invergis_mod( 'mega_heading', __( 'What we do', 'invergis' ) );
	$description = invergis_mod( 'mega_description', __( 'Technology solutions built for impact', 'invergis' ) );
	$cta_label   = invergis_mod( 'mega_cta_label', __( 'Explore all services', 'invergis' ) );
	$active      = invergis_active_mega_slug( $services );

	ob_start();
	?>
	<div class="mega" id="<?php echo esc_attr( $panel_id ); ?>" data-mega>
		<div class="mega__inner container">

			<div class="mega__col mega__col--nav">
				<p class="mega__eyebrow"><?php echo esc_html( $heading ); ?></p>
				<p class="mega__description"><?php echo esc_html( $description ); ?></p>
				<a class="mega__explore" href="<?php echo esc_url( invergis_services_url() ); ?>">
					<?php echo esc_html( $cta_label ); ?>
					<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
				</a>

				<ul class="mega__list">
					<?php foreach ( $services as $service ) : ?>
						<?php $is_active = ( $service['slug'] === $active ); ?>
						<li class="mega__list-item">
							<a
								class="mega__tab<?php echo $is_active ? ' is-active' : ''; ?>"
								href="<?php echo esc_url( $service['url'] ); ?>"
								data-mega-tab="<?php echo esc_attr( $service['slug'] ); ?>"
								aria-controls="mega-panel-<?php echo esc_attr( $service['slug'] ); ?>"
								<?php echo $is_active ? 'aria-current="true"' : ''; ?>
							>
								<span class="mega__tab-label"><?php echo esc_html( $service['menu_title'] ); ?></span>
								<?php invergis_icon( 'arrow-right', array( 'size' => 16, 'class' => 'mega__tab-arrow' ) ); ?>
							</a>
						</li>
					<?php endforeach; ?>
				</ul>
			</div>

			<div class="mega__col mega__col--detail">
				<?php foreach ( $services as $service ) : ?>
					<?php $is_active = ( $service['slug'] === $active ); ?>
					<div
						class="mega__panel"
						id="mega-panel-<?php echo esc_attr( $service['slug'] ); ?>"
						data-mega-panel="<?php echo esc_attr( $service['slug'] ); ?>"
						<?php echo $is_active ? '' : 'hidden'; ?>
					>
						<a class="mega__panel-title" href="<?php echo esc_url( $service['url'] ); ?>">
							<?php echo esc_html( $service['title'] ); ?>
							<?php invergis_icon( 'arrow-up-right', array( 'size' => 18 ) ); ?>
						</a>

						<?php if ( $service['tagline'] ) : ?>
							<p class="mega__panel-description"><?php echo esc_html( $service['tagline'] ); ?></p>
						<?php endif; ?>

						<?php if ( $service['capabilities'] ) : ?>
							<ul class="mega__links">
								<?php foreach ( $service['capabilities'] as $capability ) : ?>
									<li>
										<a href="<?php echo esc_url( $service['url'] . '#cap-' . sanitize_title( $capability ) ); ?>">
											<span><?php echo esc_html( $capability ); ?></span>
											<?php invergis_icon( 'arrow-right', array( 'size' => 14, 'class' => 'mega__link-arrow' ) ); ?>
										</a>
									</li>
								<?php endforeach; ?>
							</ul>
						<?php endif; ?>

						<div class="mega__panel-footer">
							<p><?php esc_html_e( 'Not sure where to start?', 'invergis' ); ?></p>
							<a href="<?php echo esc_url( invergis_cta_url() ); ?>">
								<?php esc_html_e( 'Talk to an architect', 'invergis' ); ?>
								<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
							</a>
						</div>
					</div>
				<?php endforeach; ?>
			</div>

			<div class="mega__col mega__col--featured">
				<?php invergis_mega_featured_insight(); ?>
			</div>

		</div>
	</div>
	<?php

	return (string) ob_get_clean();
}

/**
 * Which service the mega menu opens on.
 *
 * Defaults to the service flagged as featured, then to the current page's own
 * service, then to the first record.
 *
 * @param array $services Normalized service records.
 * @return string
 */
function invergis_active_mega_slug( $services ) {
	if ( is_singular( 'service' ) ) {
		$current = get_post_field( 'post_name', get_queried_object_id() );
		foreach ( $services as $service ) {
			if ( $service['slug'] === $current ) {
				return $current;
			}
		}
	}

	foreach ( $services as $service ) {
		if ( ! empty( $service['featured'] ) ) {
			return $service['slug'];
		}
	}

	return $services[0]['slug'];
}

/**
 * The featured insight column.
 */
function invergis_mega_featured_insight() {
	$insight = invergis_featured_insight();
	$label   = invergis_mod( 'mega_insight_label', __( 'Featured Insight', 'invergis' ) );

	if ( ! $insight ) {
		// No insights published yet: promote the insights archive instead of
		// leaving a visibly empty column.
		$archive = get_post_type_archive_link( 'insight' );
		if ( ! $archive ) {
			return;
		}
		?>
		<p class="mega__eyebrow"><?php echo esc_html( $label ); ?></p>
		<a class="mega__insight mega__insight--empty" href="<?php echo esc_url( $archive ); ?>">
			<span class="mega__insight-title"><?php esc_html_e( 'Perspectives on enterprise technology', 'invergis' ); ?></span>
			<span class="mega__insight-cta">
				<?php esc_html_e( 'Browse insights', 'invergis' ); ?>
				<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
			</span>
		</a>
		<?php
		return;
	}

	$terms = get_the_terms( $insight, 'insight_category' );
	?>
	<p class="mega__eyebrow"><?php echo esc_html( $label ); ?></p>
	<a class="mega__insight" href="<?php echo esc_url( get_permalink( $insight ) ); ?>">
		<span class="mega__insight-media">
			<?php if ( has_post_thumbnail( $insight ) ) : ?>
				<?php
				echo get_the_post_thumbnail(
					$insight,
					'invergis-mega',
					array(
						'loading' => 'lazy',
						'decoding'=> 'async',
						'alt'     => '',
					)
				);
				?>
			<?php else : ?>
				<span class="mega__insight-placeholder" aria-hidden="true">
					<?php invergis_icon( 'ai', array( 'size' => 40 ) ); ?>
				</span>
			<?php endif; ?>
		</span>

		<?php if ( $terms && ! is_wp_error( $terms ) ) : ?>
			<span class="mega__insight-category"><?php echo esc_html( $terms[0]->name ); ?></span>
		<?php endif; ?>

		<span class="mega__insight-title"><?php echo esc_html( get_the_title( $insight ) ); ?></span>

		<span class="mega__insight-cta">
			<?php esc_html_e( 'Read insight', 'invergis' ); ?>
			<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
		</span>
	</a>
	<?php
}

/**
 * Build the mobile services accordion from the same service records.
 *
 * @param string $panel_id DOM id referenced by the parent toggle.
 * @return string
 */
function invergis_get_mobile_services( $panel_id ) {
	$services = invergis_get_services();

	if ( ! $services ) {
		return '';
	}

	ob_start();
	?>
	<ul class="mobile-nav__submenu mobile-nav__submenu--services" id="<?php echo esc_attr( $panel_id ); ?>" hidden>
		<li class="mobile-nav__item mobile-nav__item--all">
			<a class="mobile-nav__link" href="<?php echo esc_url( invergis_services_url() ); ?>">
				<?php echo esc_html( invergis_mod( 'mega_cta_label', __( 'Explore all services', 'invergis' ) ) ); ?>
			</a>
		</li>

		<?php foreach ( $services as $service ) : ?>
			<li class="mobile-nav__item mobile-nav__item--parent mobile-nav__item--depth-1">
				<a class="mobile-nav__link" href="<?php echo esc_url( $service['url'] ); ?>"><?php echo esc_html( $service['menu_title'] ); ?></a>

				<?php if ( $service['capabilities'] ) : ?>
					<button
						type="button"
						class="mobile-nav__toggle"
						aria-expanded="false"
						aria-controls="mobile-service-<?php echo esc_attr( $service['slug'] ); ?>"
					>
						<span class="screen-reader-text">
							<?php
							printf(
								/* translators: %s: service name. */
								esc_html__( 'Expand %s', 'invergis' ),
								esc_html( $service['menu_title'] )
							);
							?>
						</span>
						<?php invergis_icon( 'plus', array( 'size' => 18, 'class' => 'mobile-nav__plus' ) ); ?>
						<?php invergis_icon( 'minus', array( 'size' => 18, 'class' => 'mobile-nav__minus' ) ); ?>
					</button>

					<ul class="mobile-nav__submenu" id="mobile-service-<?php echo esc_attr( $service['slug'] ); ?>" hidden>
						<?php foreach ( $service['capabilities'] as $capability ) : ?>
							<li class="mobile-nav__item mobile-nav__item--depth-2">
								<a class="mobile-nav__link" href="<?php echo esc_url( $service['url'] . '#cap-' . sanitize_title( $capability ) ); ?>">
									<?php echo esc_html( $capability ); ?>
								</a>
							</li>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>
			</li>
		<?php endforeach; ?>
	</ul>
	<?php

	return (string) ob_get_clean();
}
