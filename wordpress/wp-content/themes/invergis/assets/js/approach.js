/**
 * The Our Approach index.
 *
 * Marks which phase is currently being read, so the sticky index says where
 * you are rather than only what is coming. Everything it touches is
 * decorative: the links work without it, and every phase is on the page
 * whether or not this file runs.
 *
 * The rule is the last phase whose heading has passed the reading line — the
 * one you are reading, not the one that happens to be topmost on screen. An
 * "is it visible" test reads the same to a person but sits on a knife edge
 * where one card ends and the next begins, and flips to the wrong phase there.
 */
( function () {
	'use strict';

	var roots = Array.prototype.slice.call( document.querySelectorAll( '[data-approach-detail]' ) );

	if ( ! roots.length ) {
		return;
	}

	var tracked = [];

	roots.forEach( function ( root ) {
		var entries = Array.prototype.slice.call( root.querySelectorAll( '[data-approach-index]' ) );
		var phases = Array.prototype.slice.call( root.querySelectorAll( '[data-approach-phase]' ) );

		if ( entries.length === phases.length && phases.length > 1 ) {
			tracked.push( { entries: entries, phases: phases, current: -1 } );
		}
	} );

	if ( ! tracked.length ) {
		return;
	}

	/**
	 * The line a phase counts as being read at: below the fixed header, a
	 * comfortable way into the viewport.
	 */
	function readingLine() {
		var header = document.querySelector( '.site-header' );
		var offset = header ? header.getBoundingClientRect().height : 0;

		return offset + Math.min( 180, window.innerHeight * 0.28 );
	}

	function update() {
		var line = readingLine();

		tracked.forEach( function ( group ) {
			var current = 0;

			group.phases.forEach( function ( phase, index ) {
				if ( phase.getBoundingClientRect().top <= line ) {
					current = index;
				}
			} );

			if ( current === group.current ) {
				return;
			}

			group.current = current;

			group.entries.forEach( function ( entry, index ) {
				entry.classList.toggle( 'is-current', index === current );
			} );
		} );
	}

	var queued = false;

	function schedule() {
		if ( queued ) {
			return;
		}

		queued = true;

		window.requestAnimationFrame( function () {
			queued = false;
			update();
		} );
	}

	update();
	window.addEventListener( 'scroll', schedule, { passive: true } );
	window.addEventListener( 'resize', schedule, { passive: true } );
}() );
