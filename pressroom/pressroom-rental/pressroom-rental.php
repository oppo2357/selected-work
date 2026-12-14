<?php
/**
 * Plugin Name: Pressroom Rental
 * Description: Show a print studio rental estimate with a separate refundable deposit. Add [pressroom_rental] to a page.
 * Version: 1.0.0
 * Requires at least: 6.5
 * Requires PHP: 7.4
 * License: GPL-2.0-or-later
 * Text Domain: pressroom-rental
 */

namespace PressroomRental;

defined( 'ABSPATH' ) || exit;

const OPTION    = 'pressroom_rental_settings';
const PAGE      = 'pressroom-rental';
const SHORTCODE = 'pressroom_rental';
const DEFAULTS  = array(
	'minimum' => '1',
	'maximum' => '6',
	'rate'    => '18.00',
	'deposit' => '25.00',
);

/**
 * Work with whole cents throughout, including when reading decimal settings.
 * Returning a canonical decimal string makes repeated Settings API passes safe.
 */
function cents( $amount ) {
	$parts = explode( '.', $amount, 2 );
	return 100 * (int) $parts[0] + (int) str_pad( $parts[1] ?? '', 2, '0' );
}

function decimal( $amount ) {
	return sprintf( '%d.%02d', intdiv( $amount, 100 ), $amount % 100 );
}

function money( $amount ) {
	return '$' . number_format( intdiv( $amount, 100 ), 0, '.', ',' ) . sprintf( '.%02d', $amount % 100 );
}

/** Accept the whole schedule or keep the last valid one. */
function validate_schedule( $input ) {
	$valid = array();
	foreach ( DEFAULTS as $key => $unused ) {
		$value = is_array( $input ) && is_string( $input[ $key ] ?? null ) ? trim( $input[ $key ] ) : '';
		if ( 'minimum' === $key || 'maximum' === $key ) {
			if ( ! preg_match( '/^[1-8]$/D', $value ) ) {
				return new \WP_Error( 'hours', __( 'Enter whole hours from 1 to 8 for both rental limits.', 'pressroom-rental' ) );
			}
			$valid[ $key ] = $value;
		} else {
			if ( ! preg_match( '/^[0-9]{1,4}(?:\.[0-9]{1,2})?$/D', $value ) || ( 'rate' === $key && 0 === cents( $value ) ) ) {
				return new \WP_Error( 'amount', __( 'Use USD amounts up to $9,999.99 with at most two decimal places. The hourly rate must be positive.', 'pressroom-rental' ) );
			}
			$valid[ $key ] = decimal( cents( $value ) );
		}
	}
	if ( $valid['minimum'] > $valid['maximum'] ) {
		return new \WP_Error( 'limits', __( 'The shortest rental cannot exceed the longest rental.', 'pressroom-rental' ) );
	}
	return $valid;
}

function schedule() {
	$current = validate_schedule( get_option( OPTION, DEFAULTS ) );
	return is_wp_error( $current ) ? DEFAULTS : $current;
}

function enqueue_style() {
	wp_enqueue_style( PAGE, plugins_url( 'rental.css', __FILE__ ), array(), '1.0.0' );
}

function enqueue_for_page() {
	$post = get_queried_object();
	if ( $post instanceof \WP_Post && has_shortcode( $post->post_content, SHORTCODE ) ) {
		enqueue_style();
	}
}

function render_estimator() {
	// Also cover templates and widgets outside the main post content.
	enqueue_style();
	$settings = schedule();
	$minimum  = (int) $settings['minimum'];
	$maximum  = (int) $settings['maximum'];
	$rate     = cents( $settings['rate'] );
	$deposit  = cents( $settings['deposit'] );
	$choice   = min( $maximum, max( $minimum, 2 ) );
	$prefix   = wp_unique_id( 'pressroom-' );
	ob_start();
	require __DIR__ . '/estimator.php';
	return ob_get_clean();
}

function register_shortcode() {
	add_shortcode( SHORTCODE, __NAMESPACE__ . '\render_estimator' );
}

add_action( 'init', __NAMESPACE__ . '\register_shortcode' );
add_action( 'wp_enqueue_scripts', __NAMESPACE__ . '\enqueue_for_page' );

if ( is_admin() ) {
	require_once __DIR__ . '/settings.php';
}

