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
 * Roughly how tall one row will render, in line units.
 *
 * Used only to balance the columns. The exact pixel height depends on the
 * column width and the font, so this is a proxy: the title's wrapped line
 * count, weighted because it sets in a larger face, plus the summary's.
 *
 * @param array $record Normalized record.
 * @param string $text  The summary this row will show.
 * @return int
 */
function invergis_mega_row_weight( $record, $text ) {
	$title_lines = max( 1, (int) ceil( mb_strlen( (string) $record['title'] ) / 26 ) );

	// The stylesheet clamps the summary to four lines.
	$text_lines = min( 4, (int) ceil( mb_strlen( (string) $text ) / 34 ) );

	return ( $title_lines * 2 ) + $text_lines + 2;
}

/**
 * Split records into columns of near-equal height, keeping their order.
 *
 * Splitting ten records three ways by count alone gives 4/3/3 and leaves the
 * long column trailing a block of white space, because rows are not all the
 * same height. This partitions the list into contiguous runs that minimise the
 * tallest column instead, so the columns finish close to flush while the menu
 * still reads in the order the records are arranged in.
 *
 * @param array $items   Records.
 * @param array $weights One weight per record, in the same order.
 * @param int   $columns How many columns to fill.
 * @return array<int,array> One array of records per column.
 */
function invergis_balanced_columns( $items, $weights, $columns = 3 ) {
	$total   = count( $items );
	$columns = max( 1, min( (int) $columns, $total ) );

	if ( $total < 1 ) {
		return array();
	}

	// best[$k][$i] = the smallest achievable tallest column when the first $i
	// records are laid into $k columns. Small inputs, so the plain O(n^2 k)
	// recurrence is the clearest way to write it.
	$best = array( array_fill( 0, $total + 1, INF ) );
	$cut  = array( array_fill( 0, $total + 1, 0 ) );

	$best[0][0] = 0;
	$running    = 0;

	for ( $i = 1; $i <= $total; $i++ ) {
		$running     += $weights[ $i - 1 ];
		$best[0][ $i ] = $running;
	}

	for ( $k = 1; $k < $columns; $k++ ) {
		$best[ $k ] = array_fill( 0, $total + 1, INF );
		$cut[ $k ]  = array_fill( 0, $total + 1, 0 );

		for ( $i = 1; $i <= $total; $i++ ) {
			$tail = 0;

			for ( $j = $i; $j >= $k; $j-- ) {
				$tail += $weights[ $j - 1 ];
				$worst = max( $best[ $k - 1 ][ $j - 1 ], $tail );

				if ( $worst < $best[ $k ][ $i ] ) {
					$best[ $k ][ $i ] = $worst;
					$cut[ $k ][ $i ]  = $j - 1;
				}
			}
		}
	}

	// Walk the cuts back to get each column's slice.
	$out = array();
	$end = $total;

	for ( $k = $columns - 1; $k >= 0; $k-- ) {
		$start = ( $k > 0 ) ? $cut[ $k ][ $end ] : 0;
		array_unshift( $out, array_slice( $items, $start, $end - $start ) );
		$end = $start;
	}

	return array_values( array_filter( $out ) );
}

/**
 * Build a desktop mega-menu panel.
 *
 * Three columns of rows, an intro rail on the left and a promo on the right.
 * Every record is on screen at once, so the panel needs no tab interaction:
 * what a visitor came for is already visible when it opens.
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

	// Services lead with their summary; industries with their tagline.
	$summaries = array();
	$weights   = array();

	foreach ( $records as $record ) {
		$summary = ( 'industry' === $type && ! empty( $record['tagline'] ) )
			? $record['tagline']
			: $record['excerpt'];

		$summaries[ $record['slug'] ] = $summary;
		$weights[]                    = invergis_mega_row_weight( $record, $summary );
	}

	$columns = invergis_balanced_columns( $records, $weights, 3 );

	ob_start();
	?>
	<div class="mega" id="<?php echo esc_attr( $panel_id ); ?>">
		<div class="mega__panel-shell">

			<div class="mega__col mega__col--intro">
				<div class="mega__intro">
					<p class="mega__eyebrow"><?php echo esc_html( $config['heading'] ); ?></p>
					<p class="mega__heading"><?php echo esc_html( $config['description'] ); ?></p>

					<?php if ( ! empty( $config['text'] ) ) : ?>
						<p class="mega__text"><?php echo esc_html( $config['text'] ); ?></p>
					<?php endif; ?>

					<span class="mega__rule" aria-hidden="true"></span>

					<a class="mega__explore" href="<?php echo esc_url( $config['cta_url'] ); ?>">
						<?php echo esc_html( $config['cta_label'] ); ?>
						<?php invergis_icon( 'arrow-right', array( 'size' => 16 ) ); ?>
					</a>
				</div>

				<span class="mega__wave" aria-hidden="true">
					<svg viewBox="0 0 260 200" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false" preserveAspectRatio="none">
						<g stroke="#0E65A7" stroke-opacity=".16">
							<path d="M-40 118C20 92 62 130 108 168s90 26 150-14"/>
							<path d="M-40 146C20 120 62 158 108 196s90 26 150-14"/>
							<path d="M-40 174C20 148 62 186 108 224s90 26 150-14"/>
						</g>
					</svg>
				</span>
			</div>

			<div class="mega__col mega__col--list">
				<?php foreach ( $columns as $column ) : ?>
					<div class="mega__group">
						<?php foreach ( $column as $record ) : ?>
							<?php
							$invergis_label = sprintf(
								/* translators: %s: service or industry name. */
								__( 'Explore %s', 'invergis' ),
								$record['title']
							);

							$invergis_text = $summaries[ $record['slug'] ];
							?>
							<a class="mega-item" href="<?php echo esc_url( $record['url'] ); ?>" aria-label="<?php echo esc_attr( $invergis_label ); ?>">
								<span class="mega-item__icon" aria-hidden="true">
									<?php invergis_icon( $record['icon'], array( 'size' => 22 ) ); ?>
								</span>

								<span class="mega-item__body">
									<span class="mega-item__head">
										<span class="mega-item__title"><?php echo esc_html( $record['title'] ); ?></span>
										<?php invergis_icon( 'arrow-right', array( 'size' => 16, 'class' => 'mega-item__arrow' ) ); ?>
									</span>

									<?php if ( $invergis_text ) : ?>
										<span class="mega-item__text"><?php echo esc_html( $invergis_text ); ?></span>
									<?php endif; ?>
								</span>
							</a>
						<?php endforeach; ?>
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
