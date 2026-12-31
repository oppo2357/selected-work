<?php
namespace PressroomRental;

defined( 'ABSPATH' ) || exit;
?>
<section class="prr-estimator" aria-labelledby="<?php echo esc_attr( $prefix ); ?>-title">
	<fieldset>
		<legend class="prr-hidden"><?php esc_html_e( 'Studio rental length', 'pressroom-rental' ); ?></legend>
		<div class="prr-desk">
			<div class="prr-heading">
				<div>
					<p class="prr-name"><?php esc_html_e( 'Birch Street Printshop', 'pressroom-rental' ); ?></p>
					<h2 id="<?php echo esc_attr( $prefix ); ?>-title"><?php esc_html_e( 'Studio rental', 'pressroom-rental' ); ?></h2>
					<p class="prr-rate">
						<?php
						/* translators: %s is the hourly rate in USD. */
						echo esc_html( sprintf( __( '%s per hour', 'pressroom-rental' ), money( $rate ) ) );
						?>
					</p>
				</div>
				<img src="<?php echo esc_url( plugins_url( 'brayer.svg', __FILE__ ) ); ?>" width="160" height="144" alt="">
			</div>
			<p class="prr-prompt"><?php echo esc_html( $minimum === $maximum ? __( 'Session length', 'pressroom-rental' ) : __( 'How long do you need?', 'pressroom-rental' ) ); ?></p>
			<?php
			for ( $hours = $minimum; $hours <= $maximum; $hours++ ) :
				$id  = $prefix . '-' . $hours;
				$fee = $rate * $hours;
				/* translators: %d is a number of whole hours. */
				$duration = sprintf( _n( '%d hour', '%d hours', $hours, 'pressroom-rental' ), $hours );
				?>
				<input class="prr-radio prr-hidden" id="<?php echo esc_attr( $id ); ?>"
					type="radio" name="<?php echo esc_attr( $prefix ); ?>" value="<?php echo esc_attr( $hours ); ?>"
					aria-describedby="<?php echo esc_attr( $id ); ?>-bill" <?php checked( $choice, $hours ); ?>>
				<label class="prr-option" for="<?php echo esc_attr( $id ); ?>"><?php echo esc_html( $duration ); ?></label>
				<div class="prr-bill" id="<?php echo esc_attr( $id ); ?>-bill">
					<p class="prr-receipt"><?php esc_html_e( 'Rental estimate', 'pressroom-rental' ); ?></p>
					<dl>
						<div class="prr-line">
							<dt>
								<?php esc_html_e( 'Studio time', 'pressroom-rental' ); ?>
								<span><?php echo esc_html( $duration . ' × ' . money( $rate ) ); ?></span>
							</dt>
							<dd><?php echo esc_html( money( $fee ) ); ?></dd>
						</div>
						<?php if ( $deposit > 0 ) : ?>
							<div class="prr-line">
								<dt><?php esc_html_e( 'Refundable deposit', 'pressroom-rental' ); ?></dt>
								<dd><?php echo esc_html( money( $deposit ) ); ?></dd>
							</div>
						<?php endif; ?>
						<div class="prr-total">
							<dt><?php esc_html_e( 'Due at check-in', 'pressroom-rental' ); ?></dt>
							<dd><?php echo esc_html( money( $fee + $deposit ) ); ?></dd>
						</div>
					</dl>
					<p class="prr-refund">
						<?php
						if ( $deposit > 0 ) {
							/* translators: %s is the rental cost after refund. */
							echo esc_html( sprintf( __( 'After the deposit is returned, your cost is %s.', 'pressroom-rental' ), money( $fee ) ) );
						} else {
							esc_html_e( 'No deposit is required.', 'pressroom-rental' );
						}
						?>
					</p>
				</div>
			<?php endfor; ?>
			<p class="prr-note"><?php esc_html_e( 'Estimates in USD. Selecting a time does not reserve the studio.', 'pressroom-rental' ); ?></p>
		</div>
	</fieldset>
</section>

