/**
 * Industries panel: moving down the list changes the image beside it.
 *
 * Every image is already in the page, so selecting one is a class change and
 * nothing is fetched mid-interaction. The rows stay links: the first
 * activation of a row selects it, a second follows it. A pointer selects by
 * hovering, so a click on the row it is already over navigates straight away;
 * a touch, which cannot hover, gets one tap to look and one to go.
 */
( function () {
	'use strict';

	var lists = document.querySelectorAll( '[data-industry-list]' );

	Array.prototype.forEach.call( lists, function ( list ) {
		var section = list.closest( '.section--industry-split' );

		if ( ! section ) {
			return;
		}

		var rows  = section.querySelectorAll( '[data-industry-row]' );
		var shots = section.querySelectorAll( '[data-industry-shot]' );

		if ( rows.length < 2 || ! shots.length ) {
			return;
		}

		var current = 0;

		function select( index ) {
			if ( index === current ) {
				return;
			}

			current = index;

			Array.prototype.forEach.call( rows, function ( row ) {
				row.classList.toggle( 'is-current', Number( row.dataset.industryRow ) === index );
			} );

			Array.prototype.forEach.call( shots, function ( shot ) {
				var on = Number( shot.dataset.industryShot ) === index;

				// A lazy image three sectors down has not been fetched yet;
				// ask for it now rather than fading in to nothing.
				if ( on && shot.loading === 'lazy' ) {
					shot.loading = 'eager';
				}

				shot.classList.toggle( 'is-current', on );
			} );
		}

		Array.prototype.forEach.call( rows, function ( row ) {
			var index = Number( row.dataset.industryRow );

			row.addEventListener( 'mouseenter', function () {
				select( index );
			} );

			row.addEventListener( 'focus', function () {
				select( index );
			} );

			row.addEventListener( 'click', function ( event ) {
				// Already the one being shown: this click means go.
				if ( index === current ) {
					return;
				}

				event.preventDefault();
				select( index );
			} );
		} );
	} );
}() );
