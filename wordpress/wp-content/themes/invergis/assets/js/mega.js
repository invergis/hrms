/**
 * The mega menu's rail.
 *
 * The rail is a list of links and the detail beside it previews where the one
 * you are pointing at leads. Everything here is preview: the links navigate on
 * their own, and with this file absent the first record's panel simply stands.
 *
 * Switching follows the pointer and the keyboard both, because a visitor
 * tabbing down the rail deserves the same preview as one hovering it.
 */
( function () {
	'use strict';

	Array.prototype.forEach.call( document.querySelectorAll( '[data-mega]' ), function ( root ) {
		var rails = Array.prototype.slice.call( root.querySelectorAll( '[data-mega-rail]' ) );
		var panels = Array.prototype.slice.call( root.querySelectorAll( '[data-mega-detail]' ) );

		if ( rails.length < 2 || ! panels.length ) {
			return;
		}

		var initial = rails[ 0 ];

		function show( rail ) {
			var wanted = rail.getAttribute( 'data-mega-rail' );

			rails.forEach( function ( other ) {
				other.classList.toggle( 'is-active', other === rail );
			} );

			panels.forEach( function ( panel ) {
				panel.hidden = panel.id !== wanted;
			} );
		}

		rails.forEach( function ( rail ) {
			rail.addEventListener( 'mouseenter', function () {
				show( rail );
			} );

			rail.addEventListener( 'focus', function () {
				show( rail );
			} );
		} );

		// Leaving the menu resets it, so it opens the same way every time
		// rather than wherever the last visit happened to stop.
		var owner = root.closest( '.nav__item--mega' ) || root;

		owner.addEventListener( 'mouseleave', function () {
			show( initial );
		} );
	} );
}() );
