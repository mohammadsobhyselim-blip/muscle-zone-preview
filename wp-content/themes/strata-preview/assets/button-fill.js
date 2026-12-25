( function () {
	'use strict';

	const buttons = 'form.cart .single_add_to_cart_button:not([data-buy-now])';
	const unavailable = ':disabled, .disabled, [aria-disabled="true"], [aria-busy="true"], .is-loading';
	const canHover = window.matchMedia( '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)' );

	document.addEventListener( 'pointerover', ( event ) => {
		if ( event.pointerType === 'touch' || ! canHover.matches || document.body.dataset.buttonHover !== 'standard' ) {
			return;
		}

		const button = event.target.closest( buttons );
		if ( ! button || button.contains( event.relatedTarget ) || button.matches( unavailable ) ) {
			return;
		}

		button.dataset.previewFill = 'below';
		// Resolve the starting position below the button before transitioning in.
		window.getComputedStyle( button, '::before' ).transform;
		button.dataset.previewFill = 'filled';
	} );

	document.addEventListener( 'pointerout', ( event ) => {
		const button = event.target.closest( buttons );
		if ( button && ! button.contains( event.relatedTarget ) ) {
			// CSS transitions from the current position, even mid-fill.
			delete button.dataset.previewFill;
		}
	} );
}() );
