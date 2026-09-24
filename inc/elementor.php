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
	wp_enqueue_style( 'invergis-main', INVERGIS_URI . 'assets/css/main.css', array(), invergis_asset_version( 'assets/css/main.css' ) );
	wp_enqueue_style( 'invergis-sections', INVERGIS_URI . 'assets/css/sections.css', array( 'invergis-main' ), invergis_asset_version( 'assets/css/sections.css' ) );
}
add_action( 'elementor/editor/after_enqueue_styles', 'invergis_elementor_editor_styles' );
add_action( 'elementor/preview/enqueue_styles', 'invergis_elementor_editor_styles' );

/**
 * Offer "Edit with Elementor" on the theme's own post types.
 *
 * Elementor enables Pages and Posts and nothing else, so a service or an
 * industry has no Elementor button until somebody finds the setting under
 * Elementor → Settings → General. The theme's detail templates already hand
 * the page over to the builder when one is used, so the button should be
 * there to press.
 *
 * Runs once. An administrator who then switches a post type off keeps it off.
 */
function invergis_enable_elementor_post_types() {
	if ( ! did_action( 'elementor/loaded' ) || get_option( 'invergis_elementor_cpt_enabled' ) ) {
		return;
	}

	$supported = get_option( 'elementor_cpt_support' );
	$supported = is_array( $supported ) ? $supported : array( 'page', 'post' );

	$ours = array( 'service', 'industry', 'insight', 'case_study', 'job', 'whitepaper' );

	update_option( 'elementor_cpt_support', array_values( array_unique( array_merge( $supported, $ours ) ) ) );
	update_option( 'invergis_elementor_cpt_enabled', INVERGIS_VERSION );
}
add_action( 'admin_init', 'invergis_enable_elementor_post_types', 20 );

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

/**
 * The Elementor panel on Appearance → Theme Setup.
 *
 * Somebody who wants to edit the site in the browser has to find Elementor,
 * install it, and then discover that the theme already prepared a kit and
 * switched the builder on for services and industries. That is three pieces of
 * knowledge in three different screens, so the setup page says it in one, with
 * the install button right there.
 */
function invergis_render_elementor_panel() {
	$active = did_action( 'elementor/loaded' );
	?>
	<h2><?php esc_html_e( 'Editing pages in the browser', 'invergis' ); ?></h2>

	<?php if ( $active ) : ?>
		<p>
			<?php esc_html_e( 'Elementor is active. Open any page, service or industry and press “Edit with Elementor” to lay it out visually. A page you build there replaces the theme’s own layout for that page; delete the Elementor layout and the theme’s version comes back.', 'invergis' ); ?>
		</p>
		<ul class="ul-disc">
			<li>
				<?php
				printf(
					/* translators: %s: link to Elementor Site Settings. */
					esc_html__( 'The brand palette, fonts and container width are already in %s, so Elementor’s global styles match the theme.', 'invergis' ),
					'<a href="' . esc_url( admin_url( 'admin.php?page=elementor' ) ) . '">' . esc_html__( 'Elementor → Settings', 'invergis' ) . '</a>'
				);
				?>
			</li>
			<li><?php esc_html_e( 'Services, industries, insights, case studies, jobs and whitepapers all have the Elementor button, not just pages and posts.', 'invergis' ); ?></li>
			<li><?php esc_html_e( 'The theme’s own sections are in the Elementor panel under “Invergis” — hero, service cards, industry cards, insight cards, job cards, timeline, CTA band and the inquiry form.', 'invergis' ); ?></li>
			<li><?php esc_html_e( 'The header, footer and mega menu stay with the theme, so navigation is the same on every page.', 'invergis' ); ?></li>
		</ul>
	<?php else : ?>
		<p>
			<?php esc_html_e( 'The site is complete without a page builder. Install Elementor if you would rather arrange pages visually than through the Customizer — the theme will hand each page over to it and seed Elementor’s global colours and fonts from the brand settings, once, on the next admin screen you open.', 'invergis' ); ?>
		</p>

		<?php
		$installed = file_exists( WP_PLUGIN_DIR . '/elementor/elementor.php' );

		if ( $installed && current_user_can( 'activate_plugins' ) ) :
			$url = wp_nonce_url(
				self_admin_url( 'plugins.php?action=activate&plugin=elementor/elementor.php' ),
				'activate-plugin_elementor/elementor.php'
			);
			?>
			<p><a class="button button-primary" href="<?php echo esc_url( $url ); ?>"><?php esc_html_e( 'Activate Elementor', 'invergis' ); ?></a></p>
		<?php elseif ( ! $installed && current_user_can( 'install_plugins' ) ) : ?>
			<?php
			$url = wp_nonce_url(
				self_admin_url( 'update.php?action=install-plugin&plugin=elementor' ),
				'install-plugin_elementor'
			);
			?>
			<p><a class="button button-primary" href="<?php echo esc_url( $url ); ?>"><?php esc_html_e( 'Install Elementor', 'invergis' ); ?></a></p>
		<?php else : ?>
			<p><?php esc_html_e( 'Ask an administrator to install it from Plugins → Add New.', 'invergis' ); ?></p>
		<?php endif; ?>
	<?php endif; ?>
	<?php
}
