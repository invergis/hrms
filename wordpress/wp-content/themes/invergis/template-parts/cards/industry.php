<?php
/**
 * Industry card — a thin wrapper over the shared tile.
 *
 * @package Invergis
 *
 * @var array $args industry (normalized record), index.
 */

defined( 'ABSPATH' ) || exit;

if ( empty( $args['industry'] ) ) {
	return;
}

get_template_part(
	'template-parts/cards/tile',
	null,
	array(
		'record'  => $args['industry'],
		'type'    => 'industry',
		'index'   => isset( $args['index'] ) ? (int) $args['index'] : 0,
		'stagger' => 4,
		'variant' => isset( $args['variant'] ) ? $args['variant'] : 'media',
	)
);
