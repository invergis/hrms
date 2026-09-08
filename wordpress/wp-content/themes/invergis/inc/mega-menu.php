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
 * Wrap the final word of a heading so it can carry the accent colour.
 *
 * @param string $text Heading text.
 * @return string Escaped HTML.
 */
function invergis_accent_last_word( $text ) {
	$text  = trim( (string) $text );
	$space = strrpos( $text, ' ' );

	if ( false === $space ) {
		return '<span class="mega__heading-accent">' . esc_html( $text ) . '</span>';
	}

	return esc_html( substr( $text, 0, $space ) )
		. ' <span class="mega__heading-accent">' . esc_html( substr( $text, $space + 1 ) ) . '</span>';
}

/**
 * Build a desktop mega-menu panel.
 *
 * Every record is shown at once as a card, so the panel needs no tab
 * interaction: what a visitor wants is already on screen when it opens.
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

	$promo = $config['promo'];

	ob_start();
	?>
	<div class="mega" id="<?php echo esc_attr( $panel_id ); ?>">
		<div class="mega__panel-shell">

			<div class="mega__col mega__col--intro">
				<div class="mega__intro">
					<p class="mega__eyebrow"><span><?php echo esc_html( $config['heading'] ); ?></span></p>
					<p class="mega__heading"><?php echo invergis_accent_last_word( $config['description'] ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped in the helper. ?></p>

					<?php if ( ! empty( $config['text'] ) ) : ?>
						<p class="mega__text"><?php echo esc_html( $config['text'] ); ?></p>
					<?php endif; ?>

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
				<?php
				foreach ( $records as $index => $record ) {
					get_template_part(
						'template-parts/cards/tile',
						null,
						array(
							'record'  => $record,
							'type'    => $type,
							'index'   => $index,
							'stagger' => 1,
							'variant' => 'feature',
						)
					);
				}
				?>
			</div>

			<?php if ( $promo['heading'] ) : ?>
				<div class="mega__col mega__col--promo">
					<a class="mega-promo" href="<?php echo esc_url( $promo['cta_url'] ); ?>">
						<?php if ( $promo['image'] ) : ?>
							<span class="mega-promo__media" aria-hidden="true">
								<img src="<?php echo esc_url( $promo['image'] ); ?>" alt="" loading="lazy" decoding="async">
							</span>
						<?php endif; ?>

						<span class="mega-promo__body">
							<?php if ( $promo['eyebrow'] ) : ?>
								<span class="mega-promo__eyebrow"><?php echo esc_html( $promo['eyebrow'] ); ?></span>
							<?php endif; ?>

							<span class="mega-promo__heading"><?php echo invergis_accent_last_word( $promo['heading'] ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped in the helper. ?></span>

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
