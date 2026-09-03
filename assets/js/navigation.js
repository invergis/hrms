/**
 * Header, mega menu, mobile drawer and search behaviour.
 *
 * Hover opening is handled in CSS so the menu works before this file executes;
 * everything here is the keyboard, pointer-intent and ARIA layer on top.
 */
( function () {
	'use strict';

	// wp_localize_script casts every value to a string, so the breakpoint has to
	// be parsed back to a number before it is used in arithmetic.
	var BREAKPOINT = parseInt( ( window.invergisNav && window.invergisNav.breakpoint ) || 1024, 10 ) || 1024;
	var header = document.querySelector( '[data-header]' );
	var overlay = document.querySelector( '[data-overlay]' );
	var body = document.body;

	document.documentElement.classList.remove( 'no-js' );

	function isDesktop() {
		return window.matchMedia( '(min-width: ' + ( BREAKPOINT + 1 ) + 'px)' ).matches;
	}

	/* ---------------------------------------------------------------------
	 * Header state on scroll
	 * ------------------------------------------------------------------ */

	if ( header && body.classList.contains( 'has-transparent-header' ) ) {
		var scrollTicking = false;

		var syncHeader = function () {
			header.classList.toggle( 'is-scrolled', window.scrollY > 24 );
			scrollTicking = false;
		};

		window.addEventListener( 'scroll', function () {
			if ( ! scrollTicking ) {
				window.requestAnimationFrame( syncHeader );
				scrollTicking = true;
			}
		}, { passive: true } );

		syncHeader();
	}

	/* ---------------------------------------------------------------------
	 * Desktop dropdowns and the mega menu
	 * ------------------------------------------------------------------ */

	var parents = Array.prototype.slice.call( document.querySelectorAll( '.nav__item--has-children' ) );

	function closeAll( except ) {
		parents.forEach( function ( item ) {
			if ( item === except ) {
				return;
			}

			item.classList.remove( 'is-open' );

			var toggle = item.querySelector( ':scope > .nav__toggle' );
			if ( toggle ) {
				toggle.setAttribute( 'aria-expanded', 'false' );
			}
		} );
	}

	function openItem( item ) {
		closeAll( item );
		item.classList.add( 'is-open' );
		item.classList.remove( 'nav__item--suppressed' );

		var toggle = item.querySelector( ':scope > .nav__toggle' );
		if ( toggle ) {
			toggle.setAttribute( 'aria-expanded', 'true' );
		}
	}

	function closeItem( item, suppressHover ) {
		item.classList.remove( 'is-open' );

		var toggle = item.querySelector( ':scope > .nav__toggle' );
		if ( toggle ) {
			toggle.setAttribute( 'aria-expanded', 'false' );
		}

		if ( suppressHover ) {
			// Keep the panel shut until the pointer leaves, so Escape is not
			// immediately undone by the CSS hover rule.
			item.classList.add( 'nav__item--suppressed' );
		}
	}

	parents.forEach( function ( item ) {
		var toggle = item.querySelector( ':scope > .nav__toggle' );

		if ( toggle ) {
			toggle.addEventListener( 'click', function ( event ) {
				event.preventDefault();

				if ( ! isDesktop() ) {
					return;
				}

				if ( item.classList.contains( 'is-open' ) ) {
					closeItem( item, true );
				} else {
					openItem( item );
				}
			} );
		}

		item.addEventListener( 'mouseenter', function () {
			if ( isDesktop() ) {
				closeAll( item );
			}
		} );

		item.addEventListener( 'mouseleave', function () {
			item.classList.remove( 'nav__item--suppressed' );
			closeItem( item, false );
		} );

		item.addEventListener( 'focusin', function () {
			if ( isDesktop() ) {
				openItem( item );
			}
		} );

		item.addEventListener( 'focusout', function ( event ) {
			if ( ! item.contains( event.relatedTarget ) ) {
				closeItem( item, false );
			}
		} );
	} );

	/* ---------------------------------------------------------------------
	 * Mega menu: hovering or focusing a service swaps the centre panel
	 * ------------------------------------------------------------------ */

	Array.prototype.forEach.call( document.querySelectorAll( '[data-mega]' ), function ( mega ) {
		var tabs = Array.prototype.slice.call( mega.querySelectorAll( '[data-mega-tab]' ) );
		var panels = Array.prototype.slice.call( mega.querySelectorAll( '[data-mega-panel]' ) );

		if ( ! tabs.length || ! panels.length ) {
			return;
		}

		function activate( slug ) {
			tabs.forEach( function ( tab ) {
				var active = tab.getAttribute( 'data-mega-tab' ) === slug;
				tab.classList.toggle( 'is-active', active );

				if ( active ) {
					tab.setAttribute( 'aria-current', 'true' );
				} else {
					tab.removeAttribute( 'aria-current' );
				}
			} );

			panels.forEach( function ( panel ) {
				panel.hidden = panel.getAttribute( 'data-mega-panel' ) !== slug;
			} );
		}

		tabs.forEach( function ( tab, index ) {
			var slug = tab.getAttribute( 'data-mega-tab' );

			tab.addEventListener( 'mouseenter', function () {
				activate( slug );
			} );

			tab.addEventListener( 'focus', function () {
				activate( slug );
			} );

			// Up/Down move through the service list; Right steps into the panel.
			tab.addEventListener( 'keydown', function ( event ) {
				var target = null;

				if ( 'ArrowDown' === event.key ) {
					target = tabs[ ( index + 1 ) % tabs.length ];
				} else if ( 'ArrowUp' === event.key ) {
					target = tabs[ ( index - 1 + tabs.length ) % tabs.length ];
				} else if ( 'Home' === event.key ) {
					target = tabs[ 0 ];
				} else if ( 'End' === event.key ) {
					target = tabs[ tabs.length - 1 ];
				} else if ( 'ArrowRight' === event.key ) {
					var visible = panels.filter( function ( panel ) {
						return ! panel.hidden;
					} )[ 0 ];

					target = visible ? visible.querySelector( 'a' ) : null;
				}

				if ( target ) {
					event.preventDefault();
					target.focus();
				}
			} );
		} );
	} );

	/* ---------------------------------------------------------------------
	 * Mobile drawer
	 * ------------------------------------------------------------------ */

	var menuToggle = document.querySelector( '[data-menu-toggle]' );
	var mobileNav = document.querySelector( '[data-mobile-nav]' );
	var menuLabel = document.querySelector( '[data-menu-label]' );
	var labels = window.invergisNav || {};

	function setMenu( open ) {
		if ( ! menuToggle || ! mobileNav ) {
			return;
		}

		menuToggle.setAttribute( 'aria-expanded', open ? 'true' : 'false' );

		if ( open ) {
			mobileNav.hidden = false;
			// Force a reflow so the transform transition runs from its start value.
			void mobileNav.offsetWidth;
			mobileNav.classList.add( 'is-open' );
		} else {
			mobileNav.classList.remove( 'is-open' );
			window.setTimeout( function () {
				if ( menuToggle.getAttribute( 'aria-expanded' ) === 'false' ) {
					mobileNav.hidden = true;
				}
			}, 280 );
		}

		if ( overlay ) {
			if ( open ) {
				overlay.hidden = false;
				void overlay.offsetWidth;
				overlay.classList.add( 'is-visible' );
			} else {
				overlay.classList.remove( 'is-visible' );
				window.setTimeout( function () {
					overlay.hidden = true;
				}, 280 );
			}
		}

		body.style.overflow = open ? 'hidden' : '';

		if ( menuLabel ) {
			menuLabel.textContent = open
				? ( labels.closeLabel || 'Close menu' )
				: ( labels.openLabel || 'Open menu' );
		}
	}

	if ( menuToggle ) {
		menuToggle.addEventListener( 'click', function () {
			setMenu( menuToggle.getAttribute( 'aria-expanded' ) !== 'true' );
		} );
	}

	if ( overlay ) {
		overlay.addEventListener( 'click', function () {
			setMenu( false );
		} );
	}

	/* ---------------------------------------------------------------------
	 * Accordions: mobile menu and the approach timeline
	 * ------------------------------------------------------------------ */

	document.addEventListener( 'click', function ( event ) {
		var toggle = event.target.closest( '.mobile-nav__toggle' );

		if ( ! toggle ) {
			return;
		}

		event.preventDefault();

		var expanded = toggle.getAttribute( 'aria-expanded' ) === 'true';
		var panel = document.getElementById( toggle.getAttribute( 'aria-controls' ) );

		toggle.setAttribute( 'aria-expanded', expanded ? 'false' : 'true' );

		if ( panel ) {
			panel.hidden = expanded;
		}
	} );

	Array.prototype.forEach.call( document.querySelectorAll( '[data-approach]' ), function ( list ) {
		var steps = Array.prototype.slice.call( list.querySelectorAll( '[data-approach-step]' ) );

		steps.forEach( function ( step ) {
			var trigger = step.querySelector( '.approach__trigger' );

			if ( ! trigger ) {
				return;
			}

			var activate = function () {
				steps.forEach( function ( other ) {
					var active = other === step;
					other.classList.toggle( 'is-active', active );

					var otherTrigger = other.querySelector( '.approach__trigger' );
					if ( otherTrigger ) {
						otherTrigger.setAttribute( 'aria-expanded', active ? 'true' : 'false' );
					}
				} );
			};

			trigger.addEventListener( 'click', activate );
			trigger.addEventListener( 'mouseenter', activate );
			trigger.addEventListener( 'focus', activate );
		} );
	} );

	/* ---------------------------------------------------------------------
	 * Header search
	 * ------------------------------------------------------------------ */

	var searchToggle = document.querySelector( '[data-search-toggle]' );
	var searchPanel = document.getElementById( 'site-search' );

	if ( searchToggle && searchPanel ) {
		searchToggle.addEventListener( 'click', function () {
			var open = searchToggle.getAttribute( 'aria-expanded' ) !== 'true';

			searchToggle.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
			searchPanel.hidden = ! open;

			if ( open ) {
				var input = searchPanel.querySelector( 'input[type="search"]' );
				if ( input ) {
					input.focus();
				}
			}
		} );
	}

	/* ---------------------------------------------------------------------
	 * Global dismissal: Escape and outside clicks
	 * ------------------------------------------------------------------ */

	document.addEventListener( 'keydown', function ( event ) {
		if ( 'Escape' !== event.key ) {
			return;
		}

		// A menu opened by hover has no `is-open` class — CSS opened it — so also
		// look for the item the pointer or focus is currently inside.
		var openParent = document.querySelector( '.nav__item--has-children.is-open' );

		if ( ! openParent ) {
			for ( var i = 0; i < parents.length; i++ ) {
				if ( parents[ i ].matches( ':hover' ) || parents[ i ].contains( document.activeElement ) ) {
					openParent = parents[ i ];
					break;
				}
			}
		}

		if ( openParent ) {
			closeItem( openParent, true );

			var link = openParent.querySelector( '.nav__link' );
			if ( link && openParent.contains( document.activeElement ) ) {
				link.focus();
			}

			return;
		}

		if ( menuToggle && menuToggle.getAttribute( 'aria-expanded' ) === 'true' ) {
			setMenu( false );
			menuToggle.focus();
			return;
		}

		if ( searchToggle && searchToggle.getAttribute( 'aria-expanded' ) === 'true' ) {
			searchToggle.click();
			searchToggle.focus();
		}
	} );

	document.addEventListener( 'click', function ( event ) {
		if ( ! header || header.contains( event.target ) ) {
			return;
		}

		closeAll( null );

		if ( searchToggle && searchToggle.getAttribute( 'aria-expanded' ) === 'true' ) {
			searchToggle.setAttribute( 'aria-expanded', 'false' );
			if ( searchPanel ) {
				searchPanel.hidden = true;
			}
		}
	} );

	// Leaving the mobile breakpoint should not strand the page in a locked state.
	var lastDesktop = isDesktop();

	window.addEventListener( 'resize', function () {
		var nowDesktop = isDesktop();

		if ( nowDesktop !== lastDesktop ) {
			lastDesktop = nowDesktop;

			if ( nowDesktop ) {
				setMenu( false );
			} else {
				closeAll( null );
			}
		}
	} );
}() );
