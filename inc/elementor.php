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
			'secondary' => '#071F3D',
			'text'      => '#102A43',
			'accent'    => '#4FA3E0',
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
		array( '_id' => 'secondary', 'title' => __( 'Dark', 'invergis' ),           'color' => get_theme_mod( 'invergis_color_dark', '#071F3D' ) ),
		array( '_id' => 'text',      'title' => __( 'Text', 'invergis' ),           'color' => '#102A43' ),
		array( '_id' => 'accent',    'title' => __( 'Accent', 'invergis' ),         'color' => '#4FA3E0' ),
	);

	$settings['custom_colors'] = array(
		array( '_id' => 'ivslate',  'title' => __( 'Slate', 'invergis' ),            'color' => '#334155' ),
		array( '_id' => 'ivmuted',  'title' => __( 'Muted', 'invergis' ),            'color' => '#526579' ),
		array( '_id' => 'ivmist',   'title' => __( 'Light background', 'invergis' ), 'color' => '#EDF5FD' ),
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
			<li><?php esc_html_e( 'The theme’s own sections are in the Elementor panel under “Invergis” — every band the homepage uses, plus the service, industry, insight and job cards, the approach timeline, the CTA band and the inquiry form.', 'invergis' ); ?></li>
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

/**
 * The homepage hand-over, on the Theme Setup screen.
 *
 * The homepage is the one page Elementor cannot simply take over: it is drawn
 * by front-page.php from the Customizer rather than from page content, so
 * "Edit with Elementor" would open an empty canvas and the homepage would
 * vanish. This writes the homepage into the page first, band by band, so the
 * editor opens on the site as it stands.
 */
function invergis_render_homepage_elementor_panel() {
	if ( ! did_action( 'elementor/loaded' ) ) {
		return;
	}

	$page_id = (int) get_option( 'page_on_front' );
	$built   = $page_id && invergis_page_built_with_elementor( $page_id );
	?>
	<h2><?php esc_html_e( 'The homepage', 'invergis' ); ?></h2>

	<?php if ( $built ) : ?>
		<p>
			<?php esc_html_e( 'The homepage is an Elementor layout. Open it with Elementor to change it — every band is a widget you can reorder, edit or remove.', 'invergis' ); ?>
		</p>
		<form method="post">
			<?php wp_nonce_field( 'invergis_homepage_elementor', 'invergis_homepage_nonce' ); ?>
			<p>
				<a class="button button-primary" href="<?php echo esc_url( admin_url( 'post.php?post=' . $page_id . '&action=elementor' ) ); ?>">
					<?php esc_html_e( 'Edit the homepage with Elementor', 'invergis' ); ?>
				</a>
				<button type="submit" name="invergis_homepage_action" value="revert" class="button">
					<?php esc_html_e( 'Hand it back to the theme', 'invergis' ); ?>
				</button>
			</p>
			<p class="description">
				<?php esc_html_e( 'Handing it back deletes the Elementor layout for this page and nothing else. The theme’s own homepage returns, with its Customizer switches as they were.', 'invergis' ); ?>
			</p>
		</form>
	<?php else : ?>
		<p>
			<?php esc_html_e( 'The homepage is drawn by the theme from the Customizer, so Elementor would open it as an empty canvas. This builds it into the page first — every band the homepage shows, in the order it shows them — and then opens to be edited like any other page.', 'invergis' ); ?>
		</p>
		<form method="post">
			<?php wp_nonce_field( 'invergis_homepage_elementor', 'invergis_homepage_nonce' ); ?>
			<p>
				<button type="submit" name="invergis_homepage_action" value="build" class="button button-primary">
					<?php esc_html_e( 'Build the homepage in Elementor', 'invergis' ); ?>
				</button>
			</p>
			<p class="description">
				<?php esc_html_e( 'Reversible: a button appears here afterwards to hand the homepage back to the theme.', 'invergis' ); ?>
			</p>
		</form>
	<?php endif; ?>
	<?php
}

/**
 * Run the hand-over, either way, from the Theme Setup screen.
 *
 * @return array{message:string,error:bool}|null
 */
function invergis_handle_homepage_elementor_request() {
	if ( empty( $_POST['invergis_homepage_action'] ) ) {
		return null;
	}

	if ( ! current_user_can( 'edit_theme_options' ) ) {
		return array( 'message' => __( 'You do not have permission to do that.', 'invergis' ), 'error' => true );
	}

	$nonce = isset( $_POST['invergis_homepage_nonce'] ) ? sanitize_text_field( wp_unslash( $_POST['invergis_homepage_nonce'] ) ) : '';

	if ( ! wp_verify_nonce( $nonce, 'invergis_homepage_elementor' ) ) {
		return array( 'message' => __( 'That request could not be verified. Please try again.', 'invergis' ), 'error' => true );
	}

	$action = sanitize_key( wp_unslash( $_POST['invergis_homepage_action'] ) );
	$result = ( 'revert' === $action )
		? invergis_revert_homepage_from_elementor()
		: invergis_build_homepage_in_elementor();

	if ( is_wp_error( $result ) ) {
		return array( 'message' => $result->get_error_message(), 'error' => true );
	}

	return array(
		'message' => ( 'revert' === $action )
			? __( 'The homepage is back with the theme.', 'invergis' )
			: __( 'The homepage is now an Elementor layout. Open it with Elementor to edit it.', 'invergis' ),
		'error'   => false,
	);
}

/* -------------------------------------------------------------------------
 * Handing the homepage over to Elementor.
 * ---------------------------------------------------------------------- */

/**
 * The homepage, as Elementor element data.
 *
 * One section per homepage band, in the order front-page.php renders them and
 * honouring the same Customizer toggles, so what opens in Elementor is the
 * homepage as it stands rather than a blank canvas. Each band is the theme's
 * own widget, which renders the same template part the theme does — so the
 * markup and the CSS are identical either way, and a band can then be
 * reordered, removed or replaced like any other Elementor widget.
 *
 * @return array Elementor element data.
 */
function invergis_homepage_elementor_data() {
	// Widget name => the Customizer toggle that decides whether it is rendered.
	// A null toggle is a band the homepage always shows.
	$bands = array(
		'invergis-hero'               => null,
		'invergis-capabilities-strip' => 'show_capabilities',
		'invergis-intro'              => 'show_intro',
		'invergis-services'           => 'show_services',
		'invergis-ai'                 => 'show_ai',
		'invergis-why'                => 'show_why',
		'invergis-digital'            => 'show_digital',
		'invergis-industries'         => 'show_industries',
		'invergis-approach'           => 'show_approach',
		'invergis-insights'           => 'show_insights',
		'invergis-cta'                => null,
		'invergis-contact'            => 'show_contact',
	);

	$data = array();

	foreach ( $bands as $widget => $toggle ) {
		if ( $toggle && ! invergis_mod( $toggle ) ) {
			continue;
		}

		/*
		 * Section → column → widget. Elementor 3 can nest with containers
		 * instead, but this shape is what every version reads, and a document
		 * written once should still open in the editor two major versions on.
		 */
		$data[] = array(
			'id'       => invergis_elementor_id(),
			'elType'   => 'section',
			'settings' => array(
				'content_width' => 'full',
				'gap'           => 'no',
			),
			'elements' => array(
				array(
					'id'       => invergis_elementor_id(),
					'elType'   => 'column',
					'settings' => array( '_column_size' => 100, '_inline_size' => null ),
					'elements' => array(
						array(
							'id'         => invergis_elementor_id(),
							'elType'     => 'widget',
							'widgetType' => $widget,
							'settings'   => array(),
							'elements'   => array(),
						),
					),
					'isInner'  => false,
				),
			),
			'isInner'  => false,
		);
	}

	/**
	 * Filter the element data the homepage is handed over with.
	 *
	 * @param array $data Elementor element data.
	 */
	return apply_filters( 'invergis_homepage_elementor_data', $data );
}

/**
 * An Elementor element id: seven hex characters, as the editor generates.
 *
 * @return string
 */
function invergis_elementor_id() {
	return substr( md5( uniqid( '', true ) ), 0, 7 );
}

/**
 * Write the homepage into the front page as an Elementor document.
 *
 * Refuses to run over a page that already has Elementor content, so a layout
 * someone has built is never replaced by this.
 *
 * @return int|WP_Error The page ID, or why it could not be done.
 */
function invergis_build_homepage_in_elementor() {
	if ( ! did_action( 'elementor/loaded' ) ) {
		return new WP_Error( 'no_elementor', __( 'Elementor is not active.', 'invergis' ) );
	}

	$page_id = (int) get_option( 'page_on_front' );

	if ( ! $page_id || 'page' !== get_option( 'show_on_front' ) ) {
		return new WP_Error( 'no_front_page', __( 'No static page is set as the homepage, so there is nothing to edit. Set one under Settings → Reading.', 'invergis' ) );
	}

	if ( invergis_page_built_with_elementor( $page_id ) ) {
		return new WP_Error( 'already_built', __( 'The homepage already has an Elementor layout. Open it with Elementor to edit it, or revert it below to go back to the theme’s own homepage.', 'invergis' ) );
	}

	$data = invergis_homepage_elementor_data();

	if ( ! $data ) {
		return new WP_Error( 'no_sections', __( 'Every homepage section is switched off, so there is nothing to hand over.', 'invergis' ) );
	}

	/*
	 * Elementor keeps its data as a JSON string in post meta, and WordPress
	 * unslashes meta on the way in — so the JSON is slashed first or every
	 * quote in it is destroyed.
	 */
	update_post_meta( $page_id, '_elementor_data', wp_slash( (string) wp_json_encode( $data ) ) );
	update_post_meta( $page_id, '_elementor_edit_mode', 'builder' );
	update_post_meta( $page_id, '_elementor_template_type', 'wp-page' );

	if ( defined( 'ELEMENTOR_VERSION' ) ) {
		update_post_meta( $page_id, '_elementor_version', ELEMENTOR_VERSION );
	}

	/*
	 * The full-width template contributes the header, the content and the
	 * footer and nothing else, so Elementor's canvas matches the live page.
	 * The front end does not depend on it — front-page.php outranks a page
	 * template for the front page either way — but the editor does. Whatever
	 * was set before is kept so reverting can put it back.
	 */
	$prior = (string) get_post_meta( $page_id, '_wp_page_template', true );
	update_post_meta( $page_id, '_invergis_prior_page_template', $prior );
	update_post_meta( $page_id, '_wp_page_template', 'page-templates/template-full.php' );

	invergis_clear_elementor_cache();

	return $page_id;
}

/**
 * Hand the homepage back to the theme.
 *
 * Deletes only the Elementor meta; the page, its title and its content are
 * untouched, so this is reversible in both directions.
 *
 * @return int|WP_Error The page ID, or why it could not be done.
 */
function invergis_revert_homepage_from_elementor() {
	$page_id = (int) get_option( 'page_on_front' );

	if ( ! $page_id ) {
		return new WP_Error( 'no_front_page', __( 'No static page is set as the homepage.', 'invergis' ) );
	}

	foreach ( array( '_elementor_data', '_elementor_edit_mode', '_elementor_template_type', '_elementor_version', '_elementor_page_settings', '_elementor_controls_usage' ) as $meta ) {
		delete_post_meta( $page_id, $meta );
	}

	// Back to whatever template the page had before the hand-over.
	$prior = (string) get_post_meta( $page_id, '_invergis_prior_page_template', true );
	update_post_meta( $page_id, '_wp_page_template', $prior ? $prior : 'default' );
	delete_post_meta( $page_id, '_invergis_prior_page_template' );

	invergis_clear_elementor_cache();

	return $page_id;
}

/**
 * Drop Elementor's generated CSS so the next request rebuilds it.
 */
function invergis_clear_elementor_cache() {
	// The action and the class are checked separately: the theme should not
	// fatal because something fired the action without Elementor behind it.
	if ( ! did_action( 'elementor/loaded' ) || ! class_exists( '\Elementor\Plugin' ) ) {
		return;
	}

	$plugin = \Elementor\Plugin::$instance;

	if ( $plugin && isset( $plugin->files_manager ) ) {
		$plugin->files_manager->clear_cache();
	}
}
