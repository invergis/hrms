<?php
/**
 * Elementor integration.
 *
 * The theme works fully without Elementor. When Elementor is present it gains:
 *
 * - theme locations, so Elementor Pro can take over the header, footer and
 *   single/archive templates;
 * - a kit seeded with the brand palette and typography, so Global Colors match
 *   the theme's tokens;
 * - widgets that render the very same template parts the PHP templates use, so
 *   a page built in Elementor is visually identical to one built in code.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * Register Elementor theme locations.
 *
 * @param \ElementorPro\Modules\ThemeBuilder\Classes\Locations_Manager $manager Locations manager.
 */
function invergis_register_elementor_locations( $manager ) {
	$manager->register_all_core_location();
}
add_action( 'elementor/theme/register_locations', 'invergis_register_elementor_locations' );

/**
 * Declare the theme's Elementor support flags.
 */
function invergis_elementor_support() {
	add_theme_support( 'elementor' );
	add_theme_support( 'elementor-pro' );
	add_theme_support(
		'elementor-default-colors',
		array(
			'primary'   => '#0E65A7',
			'secondary' => '#1c242c',
			'text'      => '#111827',
			'accent'    => '#4FA3DB',
		)
	);
}
add_action( 'after_setup_theme', 'invergis_elementor_support' );

/**
 * Register the theme's widget category so its widgets group together.
 *
 * @param \Elementor\Elements_Manager $elements_manager Elements manager.
 */
function invergis_elementor_category( $elements_manager ) {
	$elements_manager->add_category(
		'invergis',
		array(
			'title' => __( 'Invergis', 'invergis' ),
			'icon'  => 'fa fa-plug',
		)
	);
}
add_action( 'elementor/elements/categories_registered', 'invergis_elementor_category' );

/**
 * Register the theme's Elementor widgets.
 *
 * @param \Elementor\Widgets_Manager $widgets_manager Widgets manager.
 */
function invergis_register_elementor_widgets( $widgets_manager ) {
	require_once INVERGIS_DIR . 'inc/elementor-widgets.php';

	if ( ! function_exists( 'invergis_elementor_widget_classes' ) ) {
		return;
	}

	foreach ( invergis_elementor_widget_classes() as $class_name ) {
		if ( class_exists( $class_name ) ) {
			$widgets_manager->register( new $class_name() );
		}
	}
}
add_action( 'elementor/widgets/register', 'invergis_register_elementor_widgets' );

/**
 * Load the theme stylesheets inside the Elementor editor canvas so widgets
 * preview exactly as they render.
 */
function invergis_elementor_editor_styles() {
	wp_enqueue_style( 'invergis-main', INVERGIS_URI . 'assets/css/main.css', array(), INVERGIS_VERSION );
	wp_enqueue_style( 'invergis-sections', INVERGIS_URI . 'assets/css/sections.css', array( 'invergis-main' ), INVERGIS_VERSION );
}
add_action( 'elementor/editor/after_enqueue_styles', 'invergis_elementor_editor_styles' );
add_action( 'elementor/preview/enqueue_styles', 'invergis_elementor_editor_styles' );

/**
 * Seed the active Elementor kit with the theme's brand palette and typography.
 *
 * Runs once, and only if the kit has not already been customised, so an
 * administrator's own palette is never overwritten.
 */
function invergis_seed_elementor_kit() {
	if ( ! did_action( 'elementor/loaded' ) || get_option( 'invergis_elementor_kit_seeded' ) ) {
		return;
	}

	$kit_id = (int) get_option( 'elementor_active_kit' );

	if ( ! $kit_id ) {
		return;
	}

	$settings = get_post_meta( $kit_id, '_elementor_page_settings', true );
	$settings = is_array( $settings ) ? $settings : array();

	$settings['system_colors'] = array(
		array( '_id' => 'primary',   'title' => __( 'Primary', 'invergis' ),        'color' => get_theme_mod( 'invergis_color_primary', '#0E65A7' ) ),
		array( '_id' => 'secondary', 'title' => __( 'Dark', 'invergis' ),           'color' => get_theme_mod( 'invergis_color_dark', '#1c242c' ) ),
		array( '_id' => 'text',      'title' => __( 'Text', 'invergis' ),           'color' => '#111827' ),
		array( '_id' => 'accent',    'title' => __( 'Accent', 'invergis' ),         'color' => '#4FA3DB' ),
	);

	$settings['custom_colors'] = array(
		array( '_id' => 'ivslate',  'title' => __( 'Slate', 'invergis' ),            'color' => '#334155' ),
		array( '_id' => 'ivmuted',  'title' => __( 'Muted', 'invergis' ),            'color' => '#61707F' ),
		array( '_id' => 'ivmist',   'title' => __( 'Light background', 'invergis' ), 'color' => '#F4F7F9' ),
		array( '_id' => 'ivwhite',  'title' => __( 'White', 'invergis' ),            'color' => '#FFFFFF' ),
		array( '_id' => 'ivnavy2',  'title' => __( 'Navy elevated', 'invergis' ),    'color' => '#0B2239' ),
	);

	$fonts = array( 'manrope' => 'Manrope', 'jakarta' => 'Plus Jakarta Sans', 'inter' => 'Inter' );
	$key   = get_theme_mod( 'invergis_font_family', 'inter' );
	$font  = isset( $fonts[ $key ] ) ? $fonts[ $key ] : 'Inter';

	$settings['system_typography'] = array(
		array(
			'_id'                 => 'primary',
			'title'               => __( 'Primary', 'invergis' ),
			'typography_typography' => 'custom',
			'typography_font_family' => $font,
			'typography_font_weight' => '600',
		),
		array(
			'_id'                 => 'secondary',
			'title'               => __( 'Secondary', 'invergis' ),
			'typography_typography' => 'custom',
			'typography_font_family' => $font,
			'typography_font_weight' => '500',
		),
		array(
			'_id'                 => 'text',
			'title'               => __( 'Body', 'invergis' ),
			'typography_typography' => 'custom',
			'typography_font_family' => $font,
			'typography_font_weight' => '400',
		),
		array(
			'_id'                 => 'accent',
			'title'               => __( 'Accent', 'invergis' ),
			'typography_typography' => 'custom',
			'typography_font_family' => $font,
			'typography_font_weight' => '600',
		),
	);

	$settings['container_width'] = array( 'unit' => 'px', 'size' => 1320 );

	update_post_meta( $kit_id, '_elementor_page_settings', $settings );
	update_option( 'invergis_elementor_kit_seeded', INVERGIS_VERSION );

	if ( class_exists( '\Elementor\Plugin' ) ) {
		\Elementor\Plugin::$instance->files_manager->clear_cache();
	}
}
add_action( 'admin_init', 'invergis_seed_elementor_kit', 20 );
