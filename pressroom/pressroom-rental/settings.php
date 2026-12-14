<?php
namespace PressroomRental;

defined( 'ABSPATH' ) || exit;

function sanitize_settings( $input ) {
	$valid = validate_schedule( $input );
	if ( is_wp_error( $valid ) ) {
		add_settings_error( OPTION, $valid->get_error_code(), $valid->get_error_message() . ' ' . __( 'No changes were saved.', 'pressroom-rental' ) );
		return schedule();
	}
	return $valid;
}

function register_fields() {
	register_setting(
		PAGE,
		OPTION,
		array(
			'type'              => 'array',
			'sanitize_callback' => __NAMESPACE__ . '\sanitize_settings',
			'default'           => DEFAULTS,
		)
	);
	add_settings_section( 'rental', '', '__return_false', PAGE );
	$fields = array(
		'minimum' => array( __( 'Shortest rental (hours)', 'pressroom-rental' ), '1', '8', '1' ),
		'maximum' => array( __( 'Longest rental (hours)', 'pressroom-rental' ), '1', '8', '1' ),
		'rate'    => array( __( 'Hourly rate (USD)', 'pressroom-rental' ), '0.01', '9999.99', '0.01' ),
		'deposit' => array( __( 'Refundable deposit (USD)', 'pressroom-rental' ), '0', '9999.99', '0.01' ),
	);
	$settings = schedule();
	foreach ( $fields as $key => $field ) {
		add_settings_field(
			$key,
			$field[0],
			__NAMESPACE__ . '\render_field',
			PAGE,
			'rental',
			array(
				'label_for' => PAGE . '-' . $key,
				'name'      => OPTION . '[' . $key . ']',
				'value'     => $settings[ $key ],
				'min'       => $field[1],
				'max'       => $field[2],
				'step'      => $field[3],
			)
		);
	}
}

function render_field( $field ) {
	?>
	<input type="number" required class="regular-text"
		id="<?php echo esc_attr( $field['label_for'] ); ?>"
		name="<?php echo esc_attr( $field['name'] ); ?>"
		min="<?php echo esc_attr( $field['min'] ); ?>" max="<?php echo esc_attr( $field['max'] ); ?>"
		step="<?php echo esc_attr( $field['step'] ); ?>" value="<?php echo esc_attr( $field['value'] ); ?>">
	<?php
}

function add_settings_page() {
	$title = __( 'Pressroom Rental', 'pressroom-rental' );
	add_options_page( $title, $title, 'manage_options', PAGE, __NAMESPACE__ . '\render_settings' );
}

function render_settings() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	?>
	<div class="wrap">
		<h1><?php echo esc_html( get_admin_page_title() ); ?></h1>
		<p><?php esc_html_e( 'Add this shortcode to a page to display the rental estimate.', 'pressroom-rental' ); ?> <code>[pressroom_rental]</code></p>
		<p><?php esc_html_e( 'Enter whole hours from 1 to 8. The shortest rental must be less than or equal to the longest. Equal limits offer one session length.', 'pressroom-rental' ); ?></p>
		<p><?php esc_html_e( 'Set the deposit to 0 to hide the deposit line and include only studio time in the total.', 'pressroom-rental' ); ?></p>
		<form action="<?php echo esc_url( admin_url( 'options.php' ) ); ?>" method="post">
			<?php
			settings_fields( PAGE );
			do_settings_sections( PAGE );
			submit_button();
			?>
		</form>
	</div>
	<?php
}

function add_settings_link( $links ) {
	if ( current_user_can( 'manage_options' ) ) {
		array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=' . PAGE ) ) . '">' . esc_html__( 'Settings', 'pressroom-rental' ) . '</a>' );
	}
	return $links;
}

add_action( 'admin_init', __NAMESPACE__ . '\register_fields' );
add_action( 'admin_menu', __NAMESPACE__ . '\add_settings_page' );
add_filter( 'plugin_action_links_' . plugin_basename( __DIR__ . '/pressroom-rental.php' ), __NAMESPACE__ . '\add_settings_link' );

