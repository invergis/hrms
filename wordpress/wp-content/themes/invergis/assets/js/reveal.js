/**
 * Scroll reveals and count-up statistics.
 *
 * Uses IntersectionObserver and unobserves on first reveal, so scrolling costs
 * nothing after an element has appeared. Anything the browser cannot observe,
 * or a visitor who prefers reduced motion, simply sees the content.
 */
( function () {
	'use strict';

	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var targets = Array.prototype.slice.call( document.querySelectorAll( '[data-reveal]' ) );
	var counters = Array.prototype.slice.call( document.querySelectorAll( '[data-count]' ) );

	function showAll() {
		targets.forEach( function ( element ) {
			element.classList.add( 'is-visible' );
		} );

		counters.forEach( function ( element ) {
			element.textContent = element.getAttribute( 'data-count' );
		} );
	}

	if ( reduced || ! ( 'IntersectionObserver' in window ) ) {
		showAll();
		return;
	}

	if ( targets.length ) {
		var revealObserver = new IntersectionObserver( function ( entries, observer ) {
			entries.forEach( function ( entry ) {
				if ( ! entry.isIntersecting ) {
					return;
				}

				var delay = entry.target.getAttribute( 'data-reveal-delay' );

				if ( delay ) {
					entry.target.style.setProperty( '--iv-reveal-delay', delay + 'ms' );
				}

				entry.target.classList.add( 'is-visible' );
				observer.unobserve( entry.target );
			} );
		}, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 } );

		targets.forEach( function ( element ) {
			revealObserver.observe( element );
		} );
	}

	if ( counters.length ) {
		var countObserver = new IntersectionObserver( function ( entries, observer ) {
			entries.forEach( function ( entry ) {
				if ( ! entry.isIntersecting ) {
					return;
				}

				countUp( entry.target );
				observer.unobserve( entry.target );
			} );
		}, { threshold: 0.4 } );

		counters.forEach( function ( element ) {
			countObserver.observe( element );
		} );
	}

	function countUp( element ) {
		var raw = element.getAttribute( 'data-count' ) || '';
		var target = parseFloat( raw.replace( /[^0-9.]/g, '' ) );

		if ( isNaN( target ) ) {
			element.textContent = raw;
			return;
		}

		var suffix = raw.replace( /[0-9.,]/g, '' );
		var duration = 1200;
		var start = null;

		function step( timestamp ) {
			if ( null === start ) {
				start = timestamp;
			}

			var progress = Math.min( ( timestamp - start ) / duration, 1 );
			// Ease-out so the number settles rather than stopping dead.
			var eased = 1 - Math.pow( 1 - progress, 3 );

			element.textContent = Math.round( target * eased ).toLocaleString() + suffix;

			if ( progress < 1 ) {
				window.requestAnimationFrame( step );
			} else {
				element.textContent = raw;
			}
		}

		window.requestAnimationFrame( step );
	}
}() );
