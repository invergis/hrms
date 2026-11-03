<?php
/**
 * Load the theme under a WordPress stand-in and render every home section.
 *
 * `php -l` only proves each file parses. This proves they load together: it
 * catches a redeclared function, an undefined one, a type error, or anything
 * else that needs the whole theme in memory before it shows up. Run from
 * anywhere; it resolves the theme as this script's parent directory.
 */
define( 'INVERGIS_DIR_FOR_STUB', dirname( __DIR__ ) . '/' );
define( 'INVERGIS_URI_FOR_STUB', 'https://example.test/wp-content/themes/invergis/' );
require __DIR__ . '/wp-stub.php';

error_reporting( E_ALL );
ini_set( 'display_errors', '1' );

set_error_handler( function ( $no, $str, $file, $line ) {
	echo "PHP NOTICE/WARNING: $str\n  at " . str_replace( INVERGIS_DIR_FOR_STUB, '', $file ) . ":$line\n";
	return true;
} );

echo "== loading functions.php ==\n";
require INVERGIS_DIR_FOR_STUB . 'functions.php';
echo "   ok, INVERGIS_VERSION=" . ( defined( 'INVERGIS_VERSION' ) ? INVERGIS_VERSION : '?' ) . "\n";

echo "== setting defaults ==\n";
$d = invergis_setting_defaults();
echo "   ai_heading=" . var_export( $d['ai_heading'] ?? null, true ) . "\n";
echo "   ai_image=" . var_export( $d['ai_image'] ?? null, true ) . "\n";

echo "== capability icon map ==\n";
$want = array(
	'AI Strategy & Consulting'    => 'knight',
	'Generative AI'               => 'sparkle',
	'Large Language Models'       => 'layers',
	'Machine Learning'            => 'ai',
	'Natural Language Processing' => 'message',
	'AI Automation'               => 'bolt',
);
$glyphs = invergis_icon_paths();
$bad = 0;
foreach ( $want as $c => $expected ) {
	$got = invergis_capability_icon( $c, 'ai', 'artificial-intelligence' );
	$has = isset( $glyphs[ $got ] ) ? '' : '  NO SUCH GLYPH';
	if ( $got !== $expected || $has ) { $bad++; }
	printf( "   %-30s -> %-10s %s%s\n", $c, $got, $got === $expected ? 'ok' : "EXPECTED $expected", $has );
}

echo "== every assigned icon exists in the glyph table ==\n";
$missing = array();
foreach ( invergis_capability_icon_map() as $slug => $caps ) {
	foreach ( $caps as $cap => $icon ) {
		if ( ! isset( $glyphs[ $icon ] ) ) { $missing[] = "$slug / $cap -> $icon"; }
	}
}
echo $missing ? "   MISSING:\n     " . implode( "\n     ", $missing ) . "\n" : "   all assigned icons exist\n";
if ( $bad || $missing ) { $GLOBALS['__fail'] = true; }

echo "== rendering every home template part ==\n";
foreach ( glob( INVERGIS_DIR_FOR_STUB . 'template-parts/home/*.php' ) as $f ) {
	ob_start();
	include $f;
	$n = strlen( ob_get_clean() );
	echo "   " . str_pad( basename( $f ), 24 ) . " $n bytes\n";
}

echo empty( $GLOBALS['__fail'] ) ? "\nALL OK\n" : "\nFAILED\n";
exit( empty( $GLOBALS['__fail'] ) ? 0 : 1 );
