<?php
/**
 * Service card — a thin wrapper over the shared tile.
 *
 * @package Invergis
 *
 * @var array $args service (normalized record), index.
 */

defined( 'ABSPATH' ) || exit;

if ( empty( $args['service'] ) ) {
	return;
}

get_template_part(
	'template-parts/cards/tile',
	null,
	array(
		'record'  => $args['service'],
		'type'    => 'service',
		'index'   => isset( $args['index'] ) ? (int) $args['index'] : 0,
		'stagger' => 3,
		'variant' => isset( $args['variant'] ) ? $args['variant'] : 'overlay',
	)
);
