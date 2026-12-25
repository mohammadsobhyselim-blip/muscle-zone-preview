( function () {
	'use strict';

	const { getPaymentMethodData, getSetting } = window.wc.wcSettings;
	const methods = [ 'cash', 'card', 'valu', 'bank', 'wallet' ];
	const isArabic = /^ar(?:-|$)/i.test( document.documentElement.lang );

	methods.forEach( ( method ) => {
		const name = 'strata_preview_' + method;
		const settings = getPaymentMethodData ? getPaymentMethodData( name, null ) : getSetting( name + '_data', null );
		if ( ! settings ) {
			return;
		}

		const details = window.wp.element.createElement( 'p', null, settings.description );
		window.wc.wcBlocksRegistry.registerPaymentMethod( {
			name: name,
			label: settings.title,
			ariaLabel: settings.title,
			placeOrderButtonLabel: isArabic ? 'تأكيد الطلب' : undefined,
			content: details,
			edit: details,
			canMakePayment: () => true,
			supports: { features: settings.supports }
		} );
	} );
}() );
