<?php
/**
 * The plugins this site runs, and how an administrator gets them.
 *
 * The theme is complete on its own — none of these is needed for the site to
 * work — but each covers something a theme should not: a page builder, a form
 * builder, spam filtering, analytics and a page cache. They are listed here so
 * Theme Setup can show what is installed and install what is not, rather than
 * leaving an administrator to find five plugins by name.
 *
 * Status is read from WordPress itself (`get_plugins()` and `is_plugin_active()`)
 * rather than from a class or constant each plugin happens to define, so nothing
 * here depends on a third party's internals.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

/**
 * The plugins the theme is built to work with.
 *
 * Keyed by wordpress.org slug, which is also the directory each installs into
 * and the handle WordPress's own installer takes.
 *
 * @return array<string,array<string,string>> name, purpose and integration note.
 */
function invergis_recommended_plugins() {
	$plugins = array(
		'elementor'                      => array(
			'name'    => __( 'Elementor', 'invergis' ),
			'purpose' => __( 'Lays out pages visually. The theme hands every page, service, industry, insight, case study, job and whitepaper over to it, and seeds Elementor’s global colours and fonts from the brand settings.', 'invergis' ),
		),
		'contact-form-7'                 => array(
			'name'    => __( 'Contact Form 7', 'invergis' ),
			'purpose' => __( 'Additional forms beyond the built-in inquiry form — a referral form, an event sign-up, a job application. The theme styles its fields, buttons and validation messages to match.', 'invergis' ),
		),
		'cleantalk-spam-protect'         => array(
			'name'    => __( 'Spam protection, Anti-Spam, FireWall by CleanTalk', 'invergis' ),
			'purpose' => __( 'Filters spam without a CAPTCHA. The theme’s inquiry form submits every entry to it for a verdict before the entry is stored, alongside the honeypot and rate limit that are always on.', 'invergis' ),
		),
		'google-analytics-for-wordpress' => array(
			'name'    => __( 'Google Analytics for WordPress by MonsterInsights', 'invergis' ),
			'purpose' => __( 'Connects the site to Google Analytics. The theme prints no tracking of its own, so there is nothing to switch off and no risk of counting a visit twice.', 'invergis' ),
		),
		'litespeed-cache'                => array(
			'name'    => __( 'LiteSpeed Cache', 'invergis' ),
			'purpose' => __( 'Page caching and asset optimisation. The theme marks any page carrying the inquiry form as uncacheable, so its security token is never served stale, and purges the pages a record appears on when that record is edited.', 'invergis' ),
		),
	);

	/**
	 * Filter the recommended plugin list.
	 *
	 * @param array $plugins Keyed by wordpress.org slug.
	 */
	return apply_filters( 'invergis_recommended_plugins', $plugins );
}

/**
 * The plugin file a slug is installed as, if it is installed.
 *
 * Found by directory rather than by a hard-coded main file, so a plugin that
 * renames its entry point between releases is still recognised.
 *
 * @param string $slug Plugin directory slug.
 * @return string Plugin file relative to the plugins directory, or ''.
 */
function invergis_plugin_file( $slug ) {
	if ( ! function_exists( 'get_plugins' ) ) {
		require_once ABSPATH . 'wp-admin/includes/plugin.php';
	}

	foreach ( array_keys( get_plugins() ) as $file ) {
		if ( 0 === strpos( $file, $slug . '/' ) ) {
			return $file;
		}
	}

	return '';
}

/**
 * Whether a plugin is active, installed but switched off, or absent.
 *
 * @param string $slug Plugin directory slug.
 * @return string active|installed|missing
 */
function invergis_plugin_state( $slug ) {
	$file = invergis_plugin_file( $slug );

	if ( ! $file ) {
		return 'missing';
	}

	if ( ! function_exists( 'is_plugin_active' ) ) {
		require_once ABSPATH . 'wp-admin/includes/plugin.php';
	}

	return is_plugin_active( $file ) ? 'active' : 'installed';
}

/**
 * Whether a recommended plugin is active. Safe to call on the front end.
 *
 * Front-end calls go through a short-lived cache: the state of five plugins is
 * read on every request that renders a form, and `get_plugins()` reads the
 * plugin directory from disk.
 *
 * @param string $slug Plugin directory slug.
 * @return bool
 */
function invergis_plugin_active( $slug ) {
	static $cache = array();

	if ( ! isset( $cache[ $slug ] ) ) {
		$cache[ $slug ] = ( 'active' === invergis_plugin_state( $slug ) );
	}

	return $cache[ $slug ];
}

/**
 * The admin URL that installs or activates a plugin, for the current user.
 *
 * Returns '' where the user may not do it, so the caller renders no button
 * rather than a link that fails on arrival.
 *
 * @param string $slug Plugin directory slug.
 * @return array{url:string,label:string}|null
 */
function invergis_plugin_action( $slug ) {
	$state = invergis_plugin_state( $slug );

	if ( 'active' === $state ) {
		return null;
	}

	if ( 'installed' === $state ) {
		if ( ! current_user_can( 'activate_plugins' ) ) {
			return null;
		}

		$file = invergis_plugin_file( $slug );

		return array(
			'url'   => wp_nonce_url(
				self_admin_url( 'plugins.php?action=activate&plugin=' . rawurlencode( $file ) ),
				'activate-plugin_' . $file
			),
			'label' => __( 'Activate', 'invergis' ),
		);
	}

	if ( ! current_user_can( 'install_plugins' ) ) {
		return null;
	}

	return array(
		'url'   => wp_nonce_url(
			self_admin_url( 'update.php?action=install-plugin&plugin=' . rawurlencode( $slug ) ),
			'install-plugin_' . $slug
		),
		'label' => __( 'Install', 'invergis' ),
	);
}

/**
 * The recommended plugins that are not yet active.
 *
 * @return array<string,array<string,string>>
 */
function invergis_missing_plugins() {
	$missing = array();

	foreach ( invergis_recommended_plugins() as $slug => $plugin ) {
		if ( 'active' !== invergis_plugin_state( $slug ) ) {
			$missing[ $slug ] = $plugin;
		}
	}

	return $missing;
}

/**
 * The plugin table on the Theme Setup screen.
 */
function invergis_render_plugins_panel() {
	$plugins = invergis_recommended_plugins();
	?>
	<h2><?php esc_html_e( 'Plugins this site is built to run', 'invergis' ); ?></h2>

	<p>
		<?php esc_html_e( 'The theme works without any of these. Each one covers something a theme should not do for itself, and the theme already knows how to work with it.', 'invergis' ); ?>
	</p>

	<table class="widefat striped">
		<thead>
			<tr>
				<th scope="col"><?php esc_html_e( 'Plugin', 'invergis' ); ?></th>
				<th scope="col"><?php esc_html_e( 'What it does here', 'invergis' ); ?></th>
				<th scope="col"><?php esc_html_e( 'Status', 'invergis' ); ?></th>
			</tr>
		</thead>
		<tbody>
			<?php foreach ( $plugins as $slug => $plugin ) : ?>
				<?php
				$state  = invergis_plugin_state( $slug );
				$action = invergis_plugin_action( $slug );
				?>
				<tr>
					<th scope="row"><?php echo esc_html( $plugin['name'] ); ?></th>
					<td><?php echo esc_html( $plugin['purpose'] ); ?></td>
					<td>
						<?php if ( 'active' === $state ) : ?>
							<span class="dashicons dashicons-yes" aria-hidden="true"></span>
							<?php esc_html_e( 'Active', 'invergis' ); ?>
						<?php elseif ( $action ) : ?>
							<a class="button" href="<?php echo esc_url( $action['url'] ); ?>"><?php echo esc_html( $action['label'] ); ?></a>
						<?php elseif ( 'installed' === $state ) : ?>
							<?php esc_html_e( 'Installed, not active', 'invergis' ); ?>
						<?php else : ?>
							<?php esc_html_e( 'Not installed', 'invergis' ); ?>
						<?php endif; ?>
					</td>
				</tr>
			<?php endforeach; ?>
		</tbody>
	</table>
	<?php
}

/**
 * A notice pointing at the Theme Setup screen while any of them is missing.
 *
 * Shown on the dashboard, the themes screen and the plugins screen only, to a
 * user who could act on it, and dismissible for good — the theme works without
 * them, so this must not become something to click past every day.
 */
function invergis_plugins_notice() {
	$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;

	if ( ! $screen || ! in_array( $screen->id, array( 'dashboard', 'themes', 'plugins' ), true ) ) {
		return;
	}

	if ( ! current_user_can( 'install_plugins' ) ) {
		return;
	}

	if ( get_user_meta( get_current_user_id(), 'invergis_plugins_notice_dismissed', true ) ) {
		return;
	}

	$missing = invergis_missing_plugins();

	if ( ! $missing ) {
		return;
	}

	$names = wp_list_pluck( $missing, 'name' );
	?>
	<div class="notice notice-info">
		<p>
			<strong><?php esc_html_e( 'Invergis theme', 'invergis' ); ?></strong> —
			<?php
			printf(
				/* translators: %s: comma-separated plugin names. */
				esc_html__( 'the site is complete without them, but these plugins are not active yet: %s.', 'invergis' ),
				esc_html( implode( ', ', $names ) )
			);
			?>
		</p>
		<p>
			<a class="button button-primary" href="<?php echo esc_url( admin_url( 'themes.php?page=invergis-setup' ) ); ?>">
				<?php esc_html_e( 'Review them', 'invergis' ); ?>
			</a>
			<a class="button" href="<?php echo esc_url( wp_nonce_url( add_query_arg( 'invergis_dismiss_plugins', '1' ), 'invergis_dismiss_plugins' ) ); ?>">
				<?php esc_html_e( 'Do not show this again', 'invergis' ); ?>
			</a>
		</p>
	</div>
	<?php
}
add_action( 'admin_notices', 'invergis_plugins_notice' );

/**
 * Store the dismissal against the user who asked for it.
 */
function invergis_dismiss_plugins_notice() {
	if ( ! isset( $_GET['invergis_dismiss_plugins'] ) ) {
		return;
	}

	$nonce = isset( $_GET['_wpnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_wpnonce'] ) ) : '';

	if ( ! wp_verify_nonce( $nonce, 'invergis_dismiss_plugins' ) || ! is_user_logged_in() ) {
		return;
	}

	update_user_meta( get_current_user_id(), 'invergis_plugins_notice_dismissed', 1 );

	wp_safe_redirect( remove_query_arg( array( 'invergis_dismiss_plugins', '_wpnonce' ) ) );
	exit;
}
add_action( 'admin_init', 'invergis_dismiss_plugins_notice' );
