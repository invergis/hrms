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
			'text'        => invergis_mod( 'mega_ind_text' ),
			'cta_label'   => invergis_mod( 'mega_ind_cta_label' ),
			'cta_url'     => $archive ? $archive : home_url( '/industries/' ),
			'limit'       => (int) invergis_mod( 'mega_ind_limit' ),
			'promo'       => array(
				'eyebrow'   => invergis_mod( 'mega_promo_eyebrow' ),
				'heading'   => invergis_mod( 'mega_promo_heading' ),
				'text'      => invergis_mod( 'mega_promo_text' ),
				'cta_label' => invergis_mod( 'mega_promo_cta_label' ),
				'cta_url'   => invergis_mod( 'mega_promo_cta_url', invergis_services_url() ),
				'image'     => invergis_mod( 'mega_promo_image', '' ),
			),
		);
	}

	return array(
		'type'        => 'service',
		'records'     => invergis_get_services(),
		'heading'     => invergis_mod( 'mega_heading' ),
		'description' => invergis_mod( 'mega_description' ),
		'text'        => invergis_mod( 'mega_text' ),
		'cta_label'   => invergis_mod( 'mega_cta_label' ),
		'cta_url'     => invergis_services_url(),
		'limit'       => (int) invergis_mod( 'mega_limit' ),
		'promo'       => array(
			'eyebrow'   => invergis_mod( 'mega_promo_eyebrow' ),
			'heading'   => invergis_mod( 'mega_promo_heading' ),
			'text'      => invergis_mod( 'mega_promo_text' ),
			'cta_label' => invergis_mod( 'mega_promo_cta_label' ),
			'cta_url'   => invergis_mod( 'mega_promo_cta_url', invergis_services_url() ),
			'image'     => invergis_mod( 'mega_promo_image', '' ),
		),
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
 * The records one menu shows.
 *
 * The panel is three columns, so a count that does not divide by three leaves
 * a column short. A limit trims the list to the ones the menu carries; the rest
 * are reached through the panel's own "Explore all…" link, which already points
 * at the archive listing every record.
 *
 * @param array $config Menu configuration.
 * @return array<int,array>
 */
function invergis_mega_records( $config ) {
	$records = $config['records'];
	$limit   = isset( $config['limit'] ) ? (int) $config['limit'] : 0;

	return ( $limit > 0 ) ? array_slice( $records, 0, $limit ) : $records;
}

/**
 * Build a desktop mega-menu panel.
 *
 * Three regions: a rail naming every record, a detail panel showing what the
 * highlighted one actually contains, and a promo. The rail is the index and
 * the detail is the answer — a visitor sees the whole range at a glance and
 * one practice in depth without leaving the menu.
 *
 * Every rail entry is a real link to its page, so the menu works as navigation
 * before any of the switching does. The detail panel is a preview of what that
 * page holds: `assets/js/mega.js` swaps it as the pointer or focus moves down
 * the rail, and with no scripting the first record's panel stands and the rail
 * still navigates.
 *
 * @param string $panel_id DOM id used by aria-controls on the trigger.
 * @param string $type     'service' or 'industry'.
 * @return string
 */
function invergis_get_mega_menu( $panel_id, $type = 'service' ) {
	$config  = invergis_mega_config( $type );
	$records = invergis_mega_records( $config );

	if ( ! $records ) {
		return '';
	}

	$promo = $config['promo'];

	ob_start();
	?>
	<div class="mega" id="<?php echo esc_attr( $panel_id ); ?>">
		<div class="mega__shell" data-mega>

			<div class="mega__rail">
				<p class="mega__eyebrow"><?php echo esc_html( $config['heading'] ); ?></p>

				<ul class="mega-rail">
					<?php foreach ( $records as $invergis_index => $record ) : ?>
						<?php
						$invergis_first    = ( 0 === $invergis_index );
						$invergis_panel_id = $panel_id . '-detail-' . $record['slug'];
						$invergis_rail_id  = $panel_id . '-rail-' . $record['slug'];
						?>
						<li class="mega-rail__row">
							<a
								class="mega-rail__item<?php echo $invergis_first ? ' is-active' : ''; ?>"
								id="<?php echo esc_attr( $invergis_rail_id ); ?>"
								href="<?php echo esc_url( $record['url'] ); ?>"
								data-mega-rail="<?php echo esc_attr( $invergis_panel_id ); ?>"
							>
								<span class="mega-rail__icon" aria-hidden="true">
									<?php invergis_icon( $record['icon'], array( 'size' => 20 ) ); ?>
								</span>

								<span class="mega-rail__title"><?php echo esc_html( $record['title'] ); ?></span>

								<?php invergis_icon( 'chevron-right', array( 'size' => 16, 'class' => 'mega-rail__arrow' ) ); ?>
							</a>
						</li>
					<?php endforeach; ?>
				</ul>

				<a class="mega__explore" href="<?php echo esc_url( $config['cta_url'] ); ?>">
					<?php echo esc_html( $config['cta_label'] ); ?>
					<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
				</a>
			</div>

			<div class="mega__detail">
				<?php foreach ( $records as $invergis_index => $record ) : ?>
					<?php
					$invergis_first    = ( 0 === $invergis_index );
					$invergis_panel_id = $panel_id . '-detail-' . $record['slug'];
					$invergis_rail_id  = $panel_id . '-rail-' . $record['slug'];
					$invergis_links    = invergis_mega_links( $record, $type );
					?>
					<div
						class="mega-detail"
						id="<?php echo esc_attr( $invergis_panel_id ); ?>"
						data-mega-detail
						aria-labelledby="<?php echo esc_attr( $invergis_rail_id ); ?>"
						<?php echo $invergis_first ? '' : 'hidden'; ?>
					>
						<a class="mega-detail__head" href="<?php echo esc_url( $record['url'] ); ?>">
							<span class="mega-detail__icon" aria-hidden="true">
								<?php invergis_icon( $record['icon'], array( 'size' => 26 ) ); ?>
							</span>

							<span class="mega-detail__title"><?php echo esc_html( $record['title'] ); ?></span>
						</a>

						<?php if ( $invergis_links ) : ?>
							<ul class="mega-detail__list">
								<?php foreach ( $invergis_links as $invergis_link ) : ?>
									<li>
										<a class="mega-detail__link" href="<?php echo esc_url( $invergis_link['url'] ); ?>">
											<span><?php echo esc_html( $invergis_link['label'] ); ?></span>
											<?php invergis_icon( 'chevron-right', array( 'size' => 16 ) ); ?>
										</a>
									</li>
								<?php endforeach; ?>
							</ul>
						<?php elseif ( ! empty( $record['excerpt'] ) ) : ?>
							<?php // Nothing itemised yet: the summary is better than an empty column. ?>
							<p class="mega-detail__text"><?php echo esc_html( $record['excerpt'] ); ?></p>
						<?php endif; ?>
					</div>
				<?php endforeach; ?>
			</div>

			<?php if ( $promo['heading'] ) : ?>
				<div class="mega__col mega__col--promo">
					<a class="mega-promo" href="<?php echo esc_url( $promo['cta_url'] ); ?>">
						<span class="mega-promo__media" aria-hidden="true">
							<?php if ( $promo['image'] ) : ?>
								<img src="<?php echo esc_url( $promo['image'] ); ?>" alt="" loading="lazy" decoding="async">
							<?php else : ?>
								<?php // No artwork set: a branded panel, so the column still reads as designed. ?>
								<span class="mega-promo__placeholder"><?php invergis_icon( 'cloud', array( 'size' => 44 ) ); ?></span>
							<?php endif; ?>
						</span>

						<span class="mega-promo__body">
							<?php if ( $promo['eyebrow'] ) : ?>
								<span class="mega-promo__eyebrow"><?php echo esc_html( $promo['eyebrow'] ); ?></span>
							<?php endif; ?>

							<span class="mega-promo__heading"><?php echo esc_html( $promo['heading'] ); ?></span>

							<?php if ( $promo['text'] ) : ?>
								<span class="mega-promo__text"><?php echo esc_html( $promo['text'] ); ?></span>
							<?php endif; ?>

							<span class="mega-promo__cta">
								<?php echo esc_html( $promo['cta_label'] ); ?>
								<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
							</span>
						</span>
					</a>
				</div>
			<?php endif; ?>

		</div>
	</div>
	<?php

	return (string) ob_get_clean();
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
	$records = invergis_mega_records( $config );

	if ( ! $records ) {
		return '';
	}

	ob_start();
	?>
	<ul class="mobile-nav__submenu mobile-nav__submenu--<?php echo esc_attr( $type ); ?>" id="<?php echo esc_attr( $panel_id ); ?>" hidden>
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
