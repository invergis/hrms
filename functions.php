<?php
/**
 * Invergis Enterprise — theme bootstrap.
 *
 * Nothing but constants and includes lives here; every feature is implemented in
 * a focused file under /inc so responsibilities stay separable.
 *
 * @package Invergis
 */

defined( 'ABSPATH' ) || exit;

define( 'INVERGIS_VERSION', '1.6.12' );
define( 'INVERGIS_DIR', trailingslashit( get_template_directory() ) );
define( 'INVERGIS_URI', trailingslashit( get_template_directory_uri() ) );

$invergis_includes = array(
	'inc/content-defaults.php', // Seed data for services and industries.
	'inc/icons.php',            // Inline SVG icon system.
	'inc/setup.php',            // Theme supports, menus, sidebars, image sizes.
	'inc/enqueue.php',          // Conditional style and script loading.
	'inc/cpt.php',              // Custom post types and taxonomies.
	'inc/capabilities.php',     // What sits behind each capability name.
	'inc/content.php',          // Service/industry data access layer.
	'inc/meta-boxes.php',       // Editorial fields for CPTs.
	'inc/customizer.php',       // Brand, contact, social and CTA settings.
	'inc/template-tags.php',    // Shared presentation helpers.
	'inc/nav-walkers.php',      // Accessible desktop and mobile menu walkers.
	'inc/mega-menu.php',        // "What We Do" mega menu renderer.
	'inc/contact-form.php',     // Native, secured inquiry form.
	'inc/seo.php',              // Meta tags, Open Graph and JSON-LD schema.
	'inc/elementor.php',        // Elementor locations, globals and widgets.
	'inc/plugins.php',          // The plugins this site runs, and how to get them.
	'inc/integrations.php',     // How the theme behaves when they are present.
	'inc/seed.php',             // One-click demo/starter content importer.
);

foreach ( $invergis_includes as $invergis_include ) {
	require_once INVERGIS_DIR . $invergis_include;
}
unset( $invergis_includes, $invergis_include );
