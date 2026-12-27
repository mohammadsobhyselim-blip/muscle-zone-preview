/*
 * Homepage hero on touch screens: hold the automatic slide change while a finger
 * is on the slider, and start the wait again afterwards, so a slide never moves
 * on right after a swipe. The theme's autoplay already pauses for the mouse, so
 * this tells it about the finger in the same way.
 */
( function () {
	document.querySelectorAll( '.mz-home-hero' ).forEach( function ( hero ) {
		function tell( type ) {
			return function () { hero.dispatchEvent( new MouseEvent( type ) ); };
		}
		hero.addEventListener( 'touchstart', tell( 'mouseenter' ), { passive: true } );
		hero.addEventListener( 'touchend', tell( 'mouseleave' ), { passive: true } );
		hero.addEventListener( 'touchcancel', tell( 'mouseleave' ), { passive: true } );
	} );
}() );
