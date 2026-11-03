<?php
/**
 * Inline SVG icon system.
 *
 * Icons are inlined rather than loaded as a font or sprite request: there are
 * few enough that the bytes are cheaper than the round trip, and inline paths
 * inherit `currentColor` so a single icon works on light and dark sections.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * The icon path library, keyed by name.
 *
 * Every path is drawn on a 24×24 grid with a 1.5 stroke and no fill.
 *
 * @return array<string,string>
 */
function invergis_icon_paths() {
	static $paths = null;

	if ( null !== $paths ) {
		return $paths;
	}

	$paths = array(
		// Interface.
		'arrow-right'    => '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
		'arrow-up-right' => '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
		'chevron-down'   => '<path d="m6 9 6 6 6-6"/>',
		'chevron-right'  => '<path d="m9 6 6 6-6 6"/>',
		'plus'           => '<path d="M12 5v14"/><path d="M5 12h14"/>',
		'minus'          => '<path d="M5 12h14"/>',
		'menu'           => '<path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h18"/>',
		'close'          => '<path d="M6 6 18 18"/><path d="M18 6 6 18"/>',
		'search'         => '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
		'check'          => '<path d="m4 12.5 5 5L20 6.5"/>',
		'alert'          => '<path d="M12 3.6 1.8 20.4h20.4z"/><path d="M12 10v4"/><path d="M12 17.2h.01"/>',
		'external'       => '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',

		// Services.
		'transform'      => '<path d="M4 8h11a4 4 0 0 1 0 8H4"/><path d="m8 4-4 4 4 4"/><path d="m16 12 4 4-4 4"/>',
		'cloud'          => '<path d="M7 19a4 4 0 0 1-.4-7.98A6 6 0 0 1 18 10.4 3.8 3.8 0 0 1 17.5 19z"/><path d="M12 12v5"/><path d="m9.5 14.5 2.5-2.5 2.5 2.5"/>',
		'data'           => '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6"/><path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6"/>',
		'ai'             => '<rect x="7" y="7" width="10" height="10" rx="2.5"/><path d="M10.5 10.5h3v3h-3z"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
		'experience'     => '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 9h6"/><path d="M7 12.5h4"/>',
		'product'        => '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5"/><path d="M12 12v9"/>',
		'erp'            => '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
		'managed'        => '<path d="M12 3 4 6v6c0 4.5 3.2 7.9 8 9 4.8-1.1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
		'consulting'     => '<path d="M4 20V9"/><path d="M10 20V5"/><path d="M16 20v-7"/><path d="M4 20h17"/><path d="m3 12 6-6 5 4 6-6"/>',
		'staffing'       => '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M17 11.5a3 3 0 1 0-2-5.3"/><path d="M17.5 20a5.5 5.5 0 0 0-2.2-4.4"/>',
		'automation'     => '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
		'security'       => '<path d="M12 3 5 6v6c0 4.4 3 8.2 7 9 4-.8 7-4.6 7-9V6z"/><path d="M12 11v3.5"/><circle cx="12" cy="9" r="0.6" fill="currentColor" stroke="none"/>',

		// Capability tiles. Drawn to the same 24-grid and 1.5 stroke as the rest,
		// so the set still reads as one family.
		'strategy'       => '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M9 21h6"/><path d="M12 18v3"/><path d="m7 13.5 3-3 2.2 2.2L17 8"/><path d="M17 11V8h-3"/>',
		'layers'         => '<path d="m12 3 8 4-8 4-8-4z"/><path d="m4 12 8 4 8-4"/><path d="m4 16.5 8 4 8-4"/>',
		// Drawn for the AI capability tiles: a knight for strategy, a sparkle
		// for generative work, a speech bubble for language and a bolt for
		// automation. The chip ('ai') and stack ('layers') were already here.
		'knight'         => '<path d="M6.4 21.5h11.2v-1.7a1.5 1.5 0 0 0-1.5-1.5H7.9a1.5 1.5 0 0 0-1.5 1.5z"/><path d="M16.1 18.3v-5c0-3-1.9-5.7-4.8-6.7L9.2 5.9 10 2.4 6.5 5.3A5.5 5.5 0 0 0 4.5 9.6l.1 1.6 2.2-2 1.5 2.1a1.7 1.7 0 0 0 1.9.5l1.7-.6-1.5 1.4a6.2 6.2 0 0 0-2 4.6v1.1"/>',
		'sparkle'        => '<path d="M10 3c.6 3.6 2.9 5.9 6.5 6.5-3.6.6-5.9 2.9-6.5 6.5-.6-3.6-2.9-5.9-6.5-6.5C7.1 8.9 9.4 6.6 10 3z"/><path d="M18 14.5c.3 1.7 1.4 2.8 3 3-1.6.3-2.7 1.4-3 3-.3-1.6-1.4-2.7-3-3 1.6-.2 2.7-1.3 3-3z"/>',
		'message'        => '<path d="M21 14.5a2.5 2.5 0 0 1-2.5 2.5H8l-4.5 4V5.5A2.5 2.5 0 0 1 6 3h12.5A2.5 2.5 0 0 1 21 5.5z"/><path d="M7.5 8h9M7.5 12h5.5"/>',
		'bolt'           => '<path d="M13.2 2 4.5 13.6h6.2L10.8 22l8.7-11.6h-6.2z"/>',
		'network'        => '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M10.4 6.7 6.2 15.9M13.6 6.7l4.2 9.2M7.2 18h9.6"/>',

		// Industries.
		'finance'        => '<path d="M3 9 12 4l9 5"/><path d="M5 9v9M10 9v9M14 9v9M19 9v9"/><path d="M3 20h18"/>',
		'technology'     => '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
		'healthcare'     => '<path d="M12 20s-7-4.3-7-9.3A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7 3.7c0 5-7 9.3-7 9.3z"/><path d="M12 10.5v4M10 12.5h4"/>',
		'insurance'      => '<path d="M12 3 5 6v6c0 4.4 3 8.2 7 9 4-.8 7-4.6 7-9V6z"/><path d="M12 8v8M8.5 12h7"/>',
		'retail'         => '<path d="M4 8h16l-1.2 11a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z"/><path d="M9 11V7a3 3 0 0 1 6 0v4"/>',
		'communications' => '<path d="M12 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/><path d="M7.8 6.3a6 6 0 0 0 0 8.4M16.2 6.3a6 6 0 0 1 0 8.4"/><path d="M5 3.5a9.5 9.5 0 0 0 0 14M19 3.5a9.5 9.5 0 0 1 0 14"/><path d="M12 12.5V21"/>',
		'manufacturing'  => '<path d="M3 20h18"/><path d="M4 20V10l5 3.5V10l5 3.5V10l5 3.5V20"/><path d="M4 10 5 4h2l1 6"/>',
		'professional'   => '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 12h18"/>',
		'public-sector'  => '<path d="M12 3 21 8H3z"/><path d="M5 11v7M9.3 11v7M14.7 11v7M19 11v7"/><path d="M3.5 18h17"/><path d="M2.5 21h19"/>',
		'logistics'      => '<rect x="2" y="6.5" width="11.5" height="9" rx="1.5"/><path d="M13.5 9.5h3.6l3.4 3.4v2.6h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/><path d="M9 18h6.5M2 15.5v2.5h2"/>',

		// Differentiators.
		'expertise'      => '<path d="m12 3 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.2l5.9-.8z"/>',
		'business'       => '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.7" fill="currentColor" stroke="none"/>',
		'flexible'       => '<path d="M4 7h6a4 4 0 0 1 4 4v2a4 4 0 0 0 4 4h2"/><path d="m17 4 3 3-3 3"/><path d="m17 14 3 3-3 3"/>',
		'innovation'     => '<path d="M9.5 18h5"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 1 3.5 10.9c-.6.4-1 1-1 1.7v.4h-5v-.4c0-.7-.4-1.3-1-1.7A6 6 0 0 1 12 3z"/>',
		'scalable'       => '<path d="M4 20V4"/><path d="M4 20h16"/><path d="m7 16 4-5 3 3 5-7"/><path d="M19 7h-3.5M19 7v3.5"/>',
		'partnership'    => '<path d="m11 8 2-1.6a2 2 0 0 1 2.4 0L20 10"/><path d="M4 10.5 8.2 7a2 2 0 0 1 2.3-.1L14 9l-2.2 2a1.7 1.7 0 0 1-2.3-.1z"/><path d="m13 13 2.5 2.2M11 15l2.2 2M9 17l1.8 1.6"/><path d="M20 10v5l-2 2"/><path d="M4 10.5V15l2 2"/>',

		// Contact and meta.
		'mail'           => '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
		'phone'          => '<path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/>',
		'pin'            => '<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
		'clock'          => '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.2 2"/>',
		'briefcase'      => '<rect x="3" y="7.5" width="18" height="12" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3 12.5h18"/>',
		'level'          => '<path d="M5 20v-6M12 20V8M19 20V4"/>',
		'calendar'       => '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17"/><path d="M8 3v4M16 3v4"/>',
		'user'           => '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
		'quote'          => '<path d="M9 14a3 3 0 1 1-3-3c0-2.5 1.6-4.4 4-5"/><path d="M19 14a3 3 0 1 1-3-3c0-2.5 1.6-4.4 4-5"/>',
		'default'        => '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',

		// Social.
		'linkedin'       => '<path d="M5.5 9v10M5.5 5.6v.1" stroke-linecap="round"/><path d="M10 19v-6a3 3 0 0 1 6 0v6"/><path d="M10 9v10"/>',
		'x'              => '<path d="m4 4 16 16M20 4 4 20"/>',
		'youtube'        => '<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="m10.5 9.5 4.5 2.5-4.5 2.5z"/>',
		'facebook'       => '<path d="M14.5 8H17V4.5h-2.5A3.5 3.5 0 0 0 11 8v2H8.5v3.5H11V21h3.5v-7.5H17L17.5 10H14.5V8.6c0-.4.2-.6.5-.6z"/>',
	);

	/**
	 * Filter the SVG icon library.
	 *
	 * @param array<string,string> $paths Icon name to inner SVG markup.
	 */
	$paths = apply_filters( 'invergis_icon_paths', $paths );

	return $paths;
}

/**
 * Print the icon sprite once per page.
 *
 * Icons appear hundreds of times on a page like the homepage — the mega menu
 * alone carries an arrow per capability. Defining each shape once as a
 * `<symbol>` and referencing it turns every instance into ~100 bytes of markup
 * instead of ~300, which measurably cuts both transfer size and DOM node count.
 * The sprite is printed at body open so the symbols always precede their uses.
 */
function invergis_icon_sprite() {
	$paths = invergis_icon_paths();

	echo '<svg class="iv-sprite" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden"><defs>';

	foreach ( $paths as $name => $markup ) {
		printf(
			'<symbol id="iv-icon-%1$s" viewBox="0 0 24 24">%2$s</symbol>',
			esc_attr( $name ),
			$markup // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Theme-owned path data from the library above.
		);
	}

	echo '</defs></svg>';
}
add_action( 'wp_body_open', 'invergis_icon_sprite', 5 );

/**
 * Return an SVG icon that references the page sprite.
 *
 * Stroke and fill presentation live in the `.icon` CSS rule rather than on each
 * element, so an instance carries only what varies: name, size and labelling.
 *
 * @param string $name  Icon name from the library.
 * @param array  $args  Optional. size (int), class (string), title (string for
 *                      standalone meaningful icons; omit for decorative icons).
 * @return string SVG markup.
 */
function invergis_get_icon( $name, $args = array() ) {
	$paths = invergis_icon_paths();
	$name  = sanitize_key( $name );

	if ( ! isset( $paths[ $name ] ) ) {
		$name = 'default';
	}

	$args = wp_parse_args(
		$args,
		array(
			'size'  => 24,
			'class' => '',
			'title' => '',
		)
	);

	$classes = trim( 'icon icon--' . $name . ' ' . $args['class'] );
	$size    = (int) $args['size'];

	$attributes = sprintf(
		'class="%1$s" width="%2$d" height="%3$d"',
		esc_attr( $classes ),
		$size,
		$size
	);

	if ( '' !== $args['title'] ) {
		$title_id    = 'icon-title-' . wp_unique_id();
		$attributes .= ' role="img" aria-labelledby="' . esc_attr( $title_id ) . '"';
		$label       = '<title id="' . esc_attr( $title_id ) . '">' . esc_html( $args['title'] ) . '</title>';
	} else {
		$attributes .= ' aria-hidden="true" focusable="false"';
		$label       = '';
	}

	return '<svg ' . $attributes . '>' . $label . '<use href="#iv-icon-' . esc_attr( $name ) . '"></use></svg>';
}

/**
 * Echo an SVG icon.
 *
 * @param string $name Icon name.
 * @param array  $args Icon arguments; see invergis_get_icon().
 */
function invergis_icon( $name, $args = array() ) {
	echo invergis_get_icon( $name, $args ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped in the getter.
}

/**
 * Icons available to editors in the service/industry meta boxes.
 *
 * @return array<string,string> Icon name to human label.
 */
function invergis_selectable_icons() {
	$names = array(
		'transform', 'cloud', 'data', 'ai', 'experience', 'product', 'erp', 'managed',
		'consulting', 'staffing', 'automation', 'security', 'finance', 'technology',
		'healthcare', 'insurance', 'retail', 'communications', 'manufacturing',
		'professional', 'public-sector', 'logistics',
		'layers', 'network', 'strategy', 'knight', 'sparkle', 'message', 'bolt',
		'expertise', 'business', 'flexible', 'innovation', 'scalable',
		'partnership', 'default',
	);

	$choices = array();
	foreach ( $names as $name ) {
		$choices[ $name ] = ucwords( str_replace( '-', ' ', $name ) );
	}

	return $choices;
}
