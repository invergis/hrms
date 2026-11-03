<?php
/** A thin WordPress stand-in: enough API surface to boot the theme. */
define( 'ABSPATH', '/wp/' );
define( 'WPINC', 'wp-includes' );
define( 'OBJECT', 'OBJECT' );
define( 'ARRAY_A', 'ARRAY_A' );
define( 'DAY_IN_SECONDS', 86400 );
define( 'HOUR_IN_SECONDS', 3600 );
define( 'MINUTE_IN_SECONDS', 60 );
define( 'WEEK_IN_SECONDS', 604800 );
define( 'ENT_QUOTES_C', ENT_QUOTES );

$GLOBALS['__mods']    = array();
$GLOBALS['__options'] = array();
$GLOBALS['__actions'] = array();

function __( $t, $d = null ) { return $t; }
function _e( $t, $d = null ) { echo $t; }
function _n( $s, $p, $n, $d = null ) { return 1 === (int) $n ? $s : $p; }
function _x( $t, $c = '', $d = null ) { return $t; }
function esc_html__( $t, $d = null ) { return esc_html( $t ); }
function esc_attr__( $t, $d = null ) { return esc_attr( $t ); }
function esc_html( $t ) { return htmlspecialchars( (string) $t, ENT_QUOTES, 'UTF-8' ); }
function esc_attr( $t ) { return esc_html( $t ); }
function esc_url( $t ) { return esc_html( $t ); }
function esc_url_raw( $t ) { return (string) $t; }
function esc_textarea( $t ) { return esc_html( $t ); }
function esc_js( $t ) { return (string) $t; }
function esc_html_e( $t, $d = null ) { echo esc_html( $t ); }
function esc_attr_e( $t, $d = null ) { echo esc_attr( $t ); }
function translate( $t, $d = null ) { return $t; }

function absint( $n ) { return abs( (int) $n ); }
function sanitize_key( $t ) { return strtolower( preg_replace( '/[^a-z0-9_\-]/i', '', (string) $t ) ); }
function sanitize_html_class( $t, $f = '' ) { return preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $t ); }
function sanitize_title( $t ) { return strtolower( preg_replace( '/[^A-Za-z0-9-]+/', '-', (string) $t ) ); }
function sanitize_text_field( $t ) { return trim( strip_tags( (string) $t ) ); }
function sanitize_textarea_field( $t ) { return trim( strip_tags( (string) $t ) ); }
function sanitize_email( $t ) { return (string) $t; }
function sanitize_file_name( $t ) { return (string) $t; }
function sanitize_hex_color( $c ) { return preg_match( '/^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/', (string) $c ) ? $c : ''; }
function is_email( $t ) { return (bool) filter_var( $t, FILTER_VALIDATE_EMAIL ); }
function trailingslashit( $s ) { return rtrim( (string) $s, '/\\' ) . '/'; }
function untrailingslashit( $s ) { return rtrim( (string) $s, '/\\' ); }
function user_trailingslashit( $s ) { return $s; }
function wp_parse_args( $a, $d = array() ) { return array_merge( (array) $d, (array) $a ); }
function wp_parse_url( $u, $c = -1 ) { return parse_url( $u, $c ); }
function wp_json_encode( $v, $f = 0 ) { return json_encode( $v, $f ); }
function wp_list_pluck( $list, $field ) {
	$out = array();
	foreach ( (array) $list as $k => $v ) { $out[ $k ] = is_object( $v ) ? ( $v->$field ?? null ) : ( $v[ $field ] ?? null ); }
	return $out;
}
function wp_strip_all_tags( $t ) { return strip_tags( (string) $t ); }
function wp_trim_words( $t, $n = 55, $m = null ) { return $t; }
function wp_unslash( $v ) { return $v; }
function wp_slash( $v ) { return $v; }
function wp_unique_id( $p = '' ) { static $i = 0; return $p . ++$i; }
function wp_generate_password( $l = 12 ) { return str_repeat( 'x', $l ); }
function wp_kses( $t, $a = array() ) { return $t; }
function wp_kses_post( $t ) { return $t; }
function is_wp_error( $t ) { return false; }
function wp_die( $m = '' ) { throw new RuntimeException( 'wp_die: ' . (string) $m ); }

function add_action( $h, $cb = null, $p = 10, $n = 1 ) { $GLOBALS['__actions'][ $h ][] = $cb; return true; }
function add_filter( $h, $cb = null, $p = 10, $n = 1 ) { return true; }
function remove_action( ...$a ) { return true; }
function remove_filter( ...$a ) { return true; }
function do_action( $h, ...$args ) {
	foreach ( $GLOBALS['__actions'][ $h ] ?? array() as $cb ) { if ( is_callable( $cb ) ) { call_user_func_array( $cb, $args ); } }
}
function apply_filters( $h, $value = null, ...$rest ) { return $value; }
function did_action( $h ) { return 0; }
function do_shortcode( $c ) { return $c; }
function has_shortcode( $c, $t ) { return false; }
function add_shortcode( $t, $cb ) { return true; }
function shortcode_atts( $pairs, $atts, $sc = '' ) { return array_merge( (array) $pairs, (array) $atts ); }

function get_theme_mod( $k, $d = false ) { return $GLOBALS['__mods'][ $k ] ?? $d; }
function set_theme_mod( $k, $v ) { $GLOBALS['__mods'][ $k ] = $v; return true; }
function remove_theme_mod( $k ) { unset( $GLOBALS['__mods'][ $k ] ); }
function get_option( $k, $d = false ) { return $GLOBALS['__options'][ $k ] ?? $d; }
function update_option( $k, $v, $a = null ) { $GLOBALS['__options'][ $k ] = $v; return true; }
function delete_option( $k ) { unset( $GLOBALS['__options'][ $k ] ); return true; }
function get_transient( $k ) { return false; }
function set_transient( $k, $v, $e = 0 ) { return true; }
function delete_transient( $k ) { return true; }

function get_template_directory() { return rtrim( INVERGIS_DIR_FOR_STUB, '/' ); }
function get_template_directory_uri() { return rtrim( INVERGIS_URI_FOR_STUB, '/' ); }
function get_stylesheet_directory() { return get_template_directory(); }
function get_stylesheet_directory_uri() { return get_template_directory_uri(); }
function get_theme_file_uri( $f = '' ) { return get_template_directory_uri() . '/' . ltrim( $f, '/' ); }
function get_theme_file_path( $f = '' ) { return get_template_directory() . '/' . ltrim( $f, '/' ); }
function home_url( $p = '/' ) { return 'https://example.test' . $p; }
function site_url( $p = '/' ) { return home_url( $p ); }
function admin_url( $p = '' ) { return 'https://example.test/wp-admin/' . $p; }
function self_admin_url( $p = '' ) { return admin_url( $p ); }
function add_query_arg( ...$a ) { return is_string( end( $a ) ) ? end( $a ) : '?'; }
function remove_query_arg( $k, $u = '' ) { return $u; }
function get_bloginfo( $s = '', $f = '' ) { return 'Invergis'; }
function bloginfo( $s = '' ) { echo get_bloginfo( $s ); }
function get_locale() { return 'en_US'; }
function current_time( $t = 'mysql' ) { return 'timestamp' === $t ? time() : date( 'Y-m-d H:i:s' ); }
function load_theme_textdomain( ...$a ) { return true; }

// Everything else the theme touches but which has no bearing on rendering.
$noop = array(
	'add_editor_style', 'add_image_size', 'add_meta_box', 'add_rewrite_rule', 'add_theme_page',
	'add_theme_support', 'comment_form', 'comments_template', 'delete_post_meta', 'dynamic_sidebar',
	'flush_rewrite_rules', 'get_footer', 'get_header', 'get_search_form', 'register_nav_menus',
	'register_post_type', 'register_sidebar', 'register_taxonomy', 'remove_menu_page', 'remove_meta_box',
	'remove_post_type_support', 'setup_postdata', 'the_comments_pagination', 'the_content', 'the_permalink',
	'the_post', 'the_post_thumbnail', 'the_title', 'update_post_meta', 'update_user_meta',
	'wp_add_inline_script', 'wp_add_inline_style', 'wp_body_open', 'wp_enqueue_script', 'wp_enqueue_style',
	'wp_footer', 'wp_head', 'wp_link_pages', 'wp_list_comments', 'wp_localize_script', 'wp_nonce_field',
	'wp_register_script', 'wp_register_style', 'wp_reset_postdata', 'wp_safe_redirect', 'wp_script_add_data',
	'wp_set_object_terms', 'body_class', 'post_class', 'language_attributes', 'wp_mail', 'wp_insert_term',
	'wp_update_nav_menu_item', 'wp_create_nav_menu', 'wp_map_sidebars_widgets', 'wp_insert_post',
	'wp_update_post', 'term_description', 'post_type_archive_title', 'wp_customize_color_control',
	'wp_customize_image_control', 'get_template_part',
);
$falsey = array(
	'comments_open', 'current_user_can', 'has_blocks', 'has_custom_logo', 'has_excerpt', 'has_nav_menu',
	'has_post_thumbnail', 'have_comments', 'have_posts', 'is_404', 'is_active_sidebar', 'is_admin',
	'is_category', 'is_front_page', 'is_home', 'is_page_template', 'is_plugin_active', 'is_post_type_archive',
	'is_search', 'is_singular', 'is_tag', 'is_tax', 'is_user_logged_in', 'post_password_required',
	'post_type_supports', 'metadata_exists', 'term_exists', 'wp_is_post_autosave', 'wp_is_post_revision',
	'wp_script_is', 'wp_style_is', 'wp_verify_nonce', 'checked', 'selected', 'is_wp_error',
	'get_edit_post_link', 'get_current_screen', 'get_queried_object', 'get_page_by_path',
	'get_post_type_object', 'get_taxonomy', 'get_the_terms', 'get_post_thumbnail_id', 'get_post',
	'wp_get_nav_menu_object', 'paginate_links', 'wp_get_document_title', 'wp_nav_menu',
);
$emptyish = array(
	'get_posts' => array(), 'get_terms' => array(), 'get_post_types' => array(), 'get_plugins' => array(),
	'get_post_ancestors' => array(), 'wp_get_post_terms' => array(), 'wp_get_nav_menu_items' => array(),
	'get_comments_number' => 0, 'get_current_user_id' => 0, 'get_queried_object_id' => 0,
	'get_post_meta' => '', 'get_post_field' => '', 'get_the_author_meta' => '', 'get_user_meta' => '',
	'get_permalink' => 'https://example.test/x/', 'get_post_type' => 'post', 'get_query_var' => '',
	'get_search_query' => '', 'get_the_archive_description' => '', 'get_the_archive_title' => '',
	'get_the_content' => '', 'get_the_date' => '2026-01-01', 'get_the_excerpt' => '',
	'get_the_modified_date' => '2026-01-01', 'get_the_post_thumbnail' => '',
	'get_the_post_thumbnail_url' => '', 'get_the_title' => 'Title', 'get_the_ID' => 0,
	'get_post_type_archive_link' => 'https://example.test/a/', 'get_term_link' => 'https://example.test/t/',
	'get_privacy_policy_url' => '', 'strip_shortcodes' => '', 'wp_get_attachment_image' => '',
	'wp_get_attachment_image_src' => array(), 'wp_get_attachment_image_url' => '',
	'wp_remote_post' => array(), 'wp_remote_retrieve_body' => '', 'wp_nonce_url' => '',
	'wp_validate_redirect' => '', 'wp_scripts' => null, 'the_ID' => 0, 'breadcrumbs' => '',
);
foreach ( $noop as $fn ) { if ( ! function_exists( $fn ) ) { eval( "function $fn(...\$a){return null;}" ); } }
foreach ( $falsey as $fn ) { if ( ! function_exists( $fn ) ) { eval( "function $fn(...\$a){return false;}" ); } }
foreach ( $emptyish as $fn => $v ) {
	if ( ! function_exists( $fn ) ) {
		$GLOBALS['__ret'][ strtolower( $fn ) ] = $v;
		eval( "function $fn(...\$a){return \$GLOBALS['__ret']['" . strtolower( $fn ) . "'];}" );
	}
}

class WP_Query { public $posts = array(); public function __construct( $a = array() ) {} public function have_posts() { return false; } }
class WP_Error { public function __construct( ...$a ) {} public function get_error_message() { return ''; } }
class WP_Customize_Control { public function __construct( ...$a ) {} }
class WP_Customize_Color_Control extends WP_Customize_Control {}
class WP_Customize_Image_Control extends WP_Customize_Control {}
class Walker_Nav_Menu { public function __construct( ...$a ) {} }
