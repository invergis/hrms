<?php
/**
 * The full-width mega menus.
 *
 * One renderer serves both "What We Do" and "Industries": the panels differ
 * only in which records they read and what the centre column links to, so the
 * layout, behaviour and accessibility plumbing are defined once. Everything is
 * driven from the `service` and `industry` post types, so the panels can never
 * drift from the pages they point at.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Configuration for one mega menu.
 *
 * @param string $type 'service' or 'industry'.
 * @return array<string,mixed>
 */
function invergis_mega_config( $type ) {
	if ( 'industry' === $type ) {
		$archive = get_post_type_archive_link( 'industry' );

		return array(
			'type'        => 'industry',
			'records'     => invergis_get_industries(),
			'heading'     => invergis_mod( 'mega_ind_heading' ),
			'description' => invergis_mod( 'mega_ind_description' ),
			'cta_label'   => invergis_mod( 'mega_ind_cta_label' ),
			'cta_url'     => $archive ? $archive : home_url( '/industries/' ),
			'insight'     => (int) get_theme_mod( 'invergis_mega_ind_insight', 0 ),
		);
	}

	return array(
		'type'        => 'service',
		'records'     => invergis_get_services(),
		'heading'     => invergis_mod( 'mega_heading' ),
		'description' => invergis_mod( 'mega_description' ),
		'cta_label'   => invergis_mod( 'mega_cta_label' ),
		'cta_url'     => invergis_services_url(),
		'insight'     => (int) get_theme_mod( 'invergis_mega_insight', 0 ),
	);
}

/**
 * The centre-column links for one record.
 *
 * Services list their capabilities; industries list the solutions they are
 * approached with. Both deep-link to the matching anchor on the detail page.
 *
 * @param array  $record Normalized record.
 * @param string $type   'service' or 'industry'.
 * @return array<int,array{label:string,url:string}>
 */
function invergis_mega_links( $record, $type ) {
	$links = array();

	if ( 'industry' === $type ) {
		foreach ( $record['solutions'] as $solution ) {
			if ( empty( $solution['title'] ) ) {
				continue;
			}
			$links[] = array(
				'label' => $solution['title'],
				'url'   => $record['url'] . '#solution-' . sanitize_title( $solution['title'] ),
			);
		}

		// Fall back to the capabilities the industry applies, when named.
		if ( ! $links ) {
			foreach ( $record['tech'] as $item ) {
				$links[] = array( 'label' => $item, 'url' => $record['url'] );
			}
		}

		return $links;
	}

	foreach ( $record['capabilities'] as $capability ) {
		$links[] = array(
			'label' => $capability,
			'url'   => $record['url'] . '#cap-' . sanitize_title( $capability ),
		);
	}

	return $links;
}

/**
 * Build a desktop mega-menu panel.
 *
 * @param string $panel_id DOM id used by aria-controls on the trigger.
 * @param string $type     'service' or 'industry'.
 * @return string
 */
function invergis_get_mega_menu( $panel_id, $type = 'service' ) {
	$config  = invergis_mega_config( $type );
	$records = $config['records'];

	if ( ! $records ) {
		return '';
	}

	$active = invergis_active_mega_slug( $records, $type );
	$prefix = 'mega-' . $type . '-panel-';

	ob_start();
	?>
	<div class="mega" id="<?php echo esc_attr( $panel_id ); ?>" data-mega>
		<div class="mega__inner container">

			<div class="mega__col mega__col--nav">
				<div class="mega__intro">
					<p class="mega__heading"><?php echo esc_html( $config['heading'] ); ?></p>
					<p class="mega__description"><?php echo esc_html( $config['description'] ); ?></p>
					<a class="mega__explore" href="<?php echo esc_url( $config['cta_url'] ); ?>">
						<?php echo esc_html( $config['cta_label'] ); ?>
						<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
					</a>
				</div>

				<ul class="mega__list">
					<?php foreach ( $records as $record ) : ?>
						<?php $is_active = ( $record['slug'] === $active ); ?>
						<li class="mega__list-item">
							<a
								class="mega__tab<?php echo $is_active ? ' is-active' : ''; ?>"
								href="<?php echo esc_url( $record['url'] ); ?>"
								data-mega-tab="<?php echo esc_attr( $record['slug'] ); ?>"
								aria-controls="<?php echo esc_attr( $prefix . $record['slug'] ); ?>"
								<?php echo $is_active ? 'aria-current="true"' : ''; ?>
							>
								<span class="mega__tab-label"><?php echo esc_html( $record['menu_title'] ); ?></span>
								<?php invergis_icon( 'chevron-right', array( 'size' => 16, 'class' => 'mega__tab-arrow' ) ); ?>
							</a>
						</li>
					<?php endforeach; ?>
				</ul>
			</div>

			<div class="mega__col mega__col--detail">
				<?php foreach ( $records as $record ) : ?>
					<?php
					$is_active = ( $record['slug'] === $active );
					$links     = invergis_mega_links( $record, $type );
					?>
					<div
						class="mega__panel"
						id="<?php echo esc_attr( $prefix . $record['slug'] ); ?>"
						data-mega-panel="<?php echo esc_attr( $record['slug'] ); ?>"
						<?php echo $is_active ? '' : 'hidden'; ?>
					>
						<div class="mega__panel-header">
							<a class="mega__panel-title" href="<?php echo esc_url( $record['url'] ); ?>">
								<?php echo esc_html( $record['title'] ); ?>
							</a>

							<?php if ( $record['tagline'] ) : ?>
								<p class="mega__panel-description"><?php echo esc_html( $record['tagline'] ); ?></p>
							<?php endif; ?>
						</div>

						<?php if ( $links ) : ?>
							<ul class="mega__links">
								<?php foreach ( $links as $link ) : ?>
									<li>
										<a href="<?php echo esc_url( $link['url'] ); ?>"><?php echo esc_html( $link['label'] ); ?></a>
									</li>
								<?php endforeach; ?>
							</ul>
						<?php endif; ?>
					</div>
				<?php endforeach; ?>
			</div>

			<div class="mega__col mega__col--featured">
				<?php invergis_mega_featured_insight( $type ); ?>
			</div>

		</div>
	</div>
	<?php

	return (string) ob_get_clean();
}

/**
 * Which record the mega menu opens on.
 *
 * Prefers the record being viewed, then one flagged as featured, then the first.
 *
 * @param array  $records Normalized records.
 * @param string $type    'service' or 'industry'.
 * @return string
 */
function invergis_active_mega_slug( $records, $type = 'service' ) {
	if ( is_singular( $type ) ) {
		$current = get_post_field( 'post_name', get_queried_object_id() );
		foreach ( $records as $record ) {
			if ( $record['slug'] === $current ) {
				return $current;
			}
		}
	}

	foreach ( $records as $record ) {
		if ( ! empty( $record['featured'] ) ) {
			return $record['slug'];
		}
	}

	return $records[0]['slug'];
}

/**
 * The featured insight column.
 *
 * The title leads and the image follows it, so the column reads as an editorial
 * promo rather than a card with a caption.
 *
 * @param string $type 'service' or 'industry'.
 */
function invergis_mega_featured_insight( $type = 'service' ) {
	$config  = invergis_mega_config( $type );
	$insight = invergis_featured_insight( $config['insight'] );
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

	$terms   = get_the_terms( $insight, 'insight_category' );
	$caption = has_excerpt( $insight ) ? wp_trim_words( get_the_excerpt( $insight ), 12, '…' ) : '';

	if ( ! $caption && $terms && ! is_wp_error( $terms ) ) {
		$caption = $terms[0]->name;
	}
	?>
	<p class="mega__eyebrow"><?php echo esc_html( $label ); ?></p>

	<a class="mega__insight" href="<?php echo esc_url( get_permalink( $insight ) ); ?>">
		<span class="mega__insight-title"><?php echo esc_html( get_the_title( $insight ) ); ?></span>

		<span class="mega__insight-media">
			<?php if ( has_post_thumbnail( $insight ) ) : ?>
				<?php
				echo get_the_post_thumbnail(
					$insight,
					'invergis-mega',
					array(
						'loading'  => 'lazy',
						'decoding' => 'async',
						'alt'      => '',
					)
				);
				?>
			<?php else : ?>
				<span class="mega__insight-placeholder" aria-hidden="true">
					<?php invergis_icon( 'ai', array( 'size' => 40 ) ); ?>
				</span>
			<?php endif; ?>
		</span>

		<?php if ( $caption ) : ?>
			<span class="mega__insight-caption"><?php echo esc_html( $caption ); ?></span>
		<?php endif; ?>

		<span class="mega__insight-cta">
			<?php esc_html_e( 'Read insight', 'invergis' ); ?>
			<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
		</span>
	</a>
	<?php
}

/**
 * Build the mobile accordion from the same records the desktop panel uses.
 *
 * @param string $panel_id DOM id referenced by the parent toggle.
 * @param string $type     'service' or 'industry'.
 * @return string
 */
function invergis_get_mobile_mega( $panel_id, $type = 'service' ) {
	$config  = invergis_mega_config( $type );
	$records = $config['records'];

	if ( ! $records ) {
		return '';
	}

	ob_start();
	?>
	<ul class="mobile-nav__submenu mobile-nav__submenu--services" id="<?php echo esc_attr( $panel_id ); ?>" hidden>
		<li class="mobile-nav__item mobile-nav__item--all">
			<a class="mobile-nav__link" href="<?php echo esc_url( $config['cta_url'] ); ?>">
				<?php echo esc_html( $config['cta_label'] ); ?>
			</a>
		</li>

		<?php foreach ( $records as $record ) : ?>
			<?php $links = invergis_mega_links( $record, $type ); ?>
			<li class="mobile-nav__item mobile-nav__item--parent mobile-nav__item--depth-1">
				<a class="mobile-nav__link" href="<?php echo esc_url( $record['url'] ); ?>"><?php echo esc_html( $record['menu_title'] ); ?></a>

				<?php if ( $links ) : ?>
					<?php $sub_id = 'mobile-' . $type . '-' . $record['slug']; ?>
					<button
						type="button"
						class="mobile-nav__toggle"
						aria-expanded="false"
						aria-controls="<?php echo esc_attr( $sub_id ); ?>"
					>
						<span class="screen-reader-text">
							<?php
							printf(
								/* translators: %s: service or industry name. */
								esc_html__( 'Expand %s', 'invergis' ),
								esc_html( $record['menu_title'] )
							);
							?>
						</span>
						<?php invergis_icon( 'plus', array( 'size' => 18, 'class' => 'mobile-nav__plus' ) ); ?>
						<?php invergis_icon( 'minus', array( 'size' => 18, 'class' => 'mobile-nav__minus' ) ); ?>
					</button>

					<ul class="mobile-nav__submenu" id="<?php echo esc_attr( $sub_id ); ?>" hidden>
						<?php foreach ( $links as $link ) : ?>
							<li class="mobile-nav__item mobile-nav__item--depth-2">
								<a class="mobile-nav__link" href="<?php echo esc_url( $link['url'] ); ?>">
									<?php echo esc_html( $link['label'] ); ?>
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

/**
 * Back-compatible alias for the services accordion.
 *
 * @param string $panel_id DOM id.
 * @return string
 */
function invergis_get_mobile_services( $panel_id ) {
	return invergis_get_mobile_mega( $panel_id, 'service' );
}
