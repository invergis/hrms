<?php
/**
 * Every function the theme declares must be declared exactly once.
 *
 * PHP fatals on a redeclaration at load, which takes the whole site down with
 * "There has been a critical error on this website" and no clue as to where.
 * `php -l` does not catch it: each file is valid on its own.
 */
$theme = rtrim( $argv[1] ?? dirname( __DIR__ ), '/' ) . '/';
$seen  = array();
$it    = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $theme ) );

foreach ( $it as $f ) {
	if ( ! $f->isFile() || 'php' !== strtolower( $f->getExtension() ) ) { continue; }
	$src   = file_get_contents( $f->getPathname() );
	$short = str_replace( $theme, '', $f->getPathname() );

	// Only top-level declarations: a method inside a class is not a clash, and
	// a declaration inside `function_exists()` is a deliberate guard.
	$tokens = token_get_all( $src );
	$depth  = 0;
	$inClass = false;
	for ( $i = 0; $i < count( $tokens ); $i++ ) {
		$t = $tokens[ $i ];
		if ( '{' === $t ) { $depth++; continue; }
		if ( '}' === $t ) { $depth--; if ( $depth <= 0 ) { $inClass = false; } continue; }
		if ( is_array( $t ) && in_array( $t[0], array( T_CLASS, T_INTERFACE, T_TRAIT ), true ) ) { $inClass = true; continue; }
		if ( is_array( $t ) && T_FUNCTION === $t[0] && ! $inClass && 0 === $depth ) {
			for ( $j = $i + 1; $j < $i + 4; $j++ ) {
				if ( isset( $tokens[ $j ] ) && is_array( $tokens[ $j ] ) && T_STRING === $tokens[ $j ][0] ) {
					$seen[ strtolower( $tokens[ $j ][1] ) ][] = $short . ':' . $tokens[ $j ][2];
					break;
				}
			}
		}
	}
}

$clashes = array_filter( $seen, function ( $places ) { return count( $places ) > 1; } );
foreach ( $clashes as $name => $places ) {
	echo "DUPLICATE $name()\n";
	foreach ( $places as $p ) { echo "   $p\n"; }
}
echo $clashes ? "\n" . count( $clashes ) . " duplicate declaration(s)\n" : count( $seen ) . " functions, no duplicates\n";
exit( $clashes ? 1 : 0 );
