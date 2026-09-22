/**
 * The services explorer's tab strip.
 *
 * The template hides all but the active panel, and a `noscript` rule releases
 * them when this file cannot run — so the section degrades to a plain stack of
 * every panel rather than to one the visitor cannot change. Here the strip
 * follows the ARIA tabs pattern: one stop in the tab order, arrow keys to
 * move, Home/End to jump.
 */
( function () {
	'use strict';

	Array.prototype.forEach.call( document.querySelectorAll( '[data-stack]' ), function ( stack ) {
		var tabs = Array.prototype.slice.call( stack.querySelectorAll( '[role="tab"]' ) );

		if ( tabs.length < 2 ) {
			return;
		}

		function panelFor( tab ) {
			return document.getElementById( tab.getAttribute( 'aria-controls' ) );
		}

		function select( tab, moveFocus ) {
			tabs.forEach( function ( other ) {
				var isActive = other === tab;
				var panel = panelFor( other );

				other.setAttribute( 'aria-selected', isActive ? 'true' : 'false' );
				other.setAttribute( 'tabindex', isActive ? '0' : '-1' );
				other.classList.toggle( 'is-active', isActive );

				if ( panel ) {
					panel.hidden = ! isActive;
				}
			} );

			if ( moveFocus ) {
				tab.focus();
			}

			// A long strip scrolls: keep the chosen tab in view without
			// scrolling the page to it.
			if ( tab.scrollIntoView ) {
				tab.scrollIntoView( { block: 'nearest', inline: 'nearest' } );
			}
		}

		tabs.forEach( function ( tab, index ) {
			tab.addEventListener( 'click', function () {
				select( tab, false );
			} );

			tab.addEventListener( 'keydown', function ( event ) {
				var target = null;

				if ( 'ArrowRight' === event.key || 'ArrowDown' === event.key ) {
					target = tabs[ ( index + 1 ) % tabs.length ];
				} else if ( 'ArrowLeft' === event.key || 'ArrowUp' === event.key ) {
					target = tabs[ ( index - 1 + tabs.length ) % tabs.length ];
				} else if ( 'Home' === event.key ) {
					target = tabs[ 0 ];
				} else if ( 'End' === event.key ) {
					target = tabs[ tabs.length - 1 ];
				}

				if ( target ) {
					event.preventDefault();
					select( target, true );
				}
			} );
		} );

		// Re-assert the initial state, in case the markup ever disagrees with
		// itself about which tab is selected.
		var initial = tabs.filter( function ( tab ) {
			return 'true' === tab.getAttribute( 'aria-selected' );
		} )[ 0 ] || tabs[ 0 ];

		tabs.forEach( function ( tab ) {
			var panel = panelFor( tab );

			if ( panel ) {
				panel.hidden = tab !== initial;
			}
		} );

		stack.classList.add( 'stack--ready' );
	} );
}() );
