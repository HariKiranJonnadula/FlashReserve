import * as nodemailer from 'nodemailer';
import { redis, pubRedis } from '../redis';
import { prisma } from '../database';

export const REDIS_NOTIFICATIONS_CHANNEL = 'events:notifications';

export class NotificationWorker {
  private transporter: nodemailer.Transporter | null = null;
  private subRedis: typeof redis | null = null;

  async start() {
    console.log('📬 Initializing Notification Worker with Nodemailer...');

    // Configure Mailer Transport
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (smtpHost && smtpUser) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      console.log(`📧 Configured SMTP Mailer using host: ${smtpHost}`);
    } else {
      // Create Ethereal test account or local logger for instant zero-config testing
      try {
        const testAccount = await nodemailer.createTestAccount();
        this.transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
        });
        console.log(`📧 Configured Ethereal Test Mailer (${testAccount.user})`);
      } catch (err) {
        // Fallback: JSON console stream transport
        this.transporter = nodemailer.createTransport({
          jsonTransport: true,
        });
        console.log('📧 Configured Stream JSON Mailer for development');
      }
    }

    // Subscribe to notifications Redis channel
    this.subRedis = redis.duplicate();
    await this.subRedis.subscribe(REDIS_NOTIFICATIONS_CHANNEL);

    this.subRedis.on('message', async (channel, message) => {
      if (channel === REDIS_NOTIFICATIONS_CHANNEL) {
        try {
          const payload = JSON.parse(message);
          await this.handleNotification(payload);
        } catch (err) {
          console.error('❌ Error processing notification event:', err.message);
        }
      }
    });

    console.log(`📡 Notification Worker listening on channel: ${REDIS_NOTIFICATIONS_CHANNEL}`);
  }

  async stop() {
    if (this.subRedis) {
      await this.subRedis.unsubscribe(REDIS_NOTIFICATIONS_CHANNEL);
      this.subRedis.disconnect();
    }
    console.log('🛑 Notification Worker stopped');
  }

  private async handleNotification(payload: {
    type: string;
    bookingId: string;
    eventId: string;
    seatId: string;
    userId: string;
    paymentReference: string;
  }) {
    if (payload.type !== 'BOOKING_CONFIRMED') return;

    try {
      // 1. Fetch full booking details from DB
      const booking = await prisma.booking.findUnique({
        where: { id: payload.bookingId },
        include: {
          user: true,
          event: true,
          seat: true,
        },
      });

      if (!booking || !booking.user) {
        console.warn(`Booking or user not found for notification [ID: ${payload.bookingId}]`);
        return;
      }

      const userEmail = booking.user.email;
      const userName = booking.user.fullName;
      const eventName = booking.event.name;
      const venue = booking.event.venue;
      const eventDate = new Date(booking.event.eventDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      const seatLabel = `${booking.seat.rowNumber}${booking.seat.seatNumber.toString().padStart(2, '0')}`;
      const section = booking.seat.section;
      const amount = Number(booking.amount);
      const paymentRef = booking.paymentReference;

      // 2. Generate HTML ticket receipt
      const htmlReceipt = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #080B10; color: #F1F5F9; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: #0E131F; border: 1px solid #1E293B; border-radius: 16px; overflow: hidden; }
            .header { background: linear-gradient(135deg, #0284C7 0%, #38BDF8 100%); padding: 30px 24px; text-align: center; color: #080B10; }
            .content { padding: 24px; }
            .ticket-box { background: #161D2F; border: 1px solid rgba(56, 189, 248, 0.4); border-radius: 12px; padding: 20px; margin: 20px 0; }
            .field { margin-bottom: 12px; }
            .field-label { font-size: 11px; text-transform: uppercase; color: #94A3B8; font-weight: bold; letter-spacing: 0.05em; }
            .field-value { font-size: 16px; font-weight: bold; color: #FFFFFF; }
            .badge { display: inline-block; padding: 4px 10px; background: rgba(16, 185, 129, 0.2); border: 1px solid #10B981; color: #10B981; border-radius: 9999px; font-size: 11px; font-weight: bold; }
            .footer { text-align: center; font-size: 12px; color: #64748B; padding: 20px; border-top: 1px solid #1E293B; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 24px; font-weight: 800;">⚡ FlashReserve</h1>
              <p style="margin: 4px 0 0 0; font-size: 14px; font-weight: 600;">Official Ticket Confirmation</p>
            </div>
            <div class="content">
              <p>Hi <strong>${userName}</strong>,</p>
              <p>Your tickets have been secured successfully for:</p>
              
              <div class="ticket-box">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                  <span class="badge">● CONFIRMED BOOKING</span>
                  <span style="font-family: monospace; font-size: 12px; color: #38BDF8;">#${payload.bookingId.substring(0, 8)}</span>
                </div>
                
                <div class="field">
                  <div class="field-label">Event</div>
                  <div class="field-value">${eventName}</div>
                </div>

                <div class="field">
                  <div class="field-label">Venue & Date</div>
                  <div class="field-value" style="font-size: 14px; color: #CBD5E1;">${venue} — ${eventDate}</div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 16px; padding-top: 16px; border-top: 1px solid #222C44;">
                  <div class="field">
                    <div class="field-label">Seat Location</div>
                    <div class="field-value" style="color: #38BDF8;">Seat ${seatLabel} (${section})</div>
                  </div>
                  <div class="field">
                    <div class="field-label">Total Amount</div>
                    <div class="field-value" style="color: #10B981;">₹${amount.toLocaleString()}</div>
                  </div>
                </div>

                <div class="field" style="margin-top: 12px;">
                  <div class="field-label">Payment Reference</div>
                  <div class="field-value" style="font-family: monospace; font-size: 13px; color: #E2E8F0;">${paymentRef}</div>
                </div>
              </div>

              <p style="font-size: 13px; color: #94A3B8; line-height: 1.5;">
                Please present this digital receipt or your barcode in the FlashReserve portal at the entrance gate for scanner validation.
              </p>
            </div>
            <div class="footer">
              &copy; 2026 FlashReserve Technologies Inc. Zero Double-Booking High-Concurrency Engine.
            </div>
          </div>
        </body>
        </html>
      `;

      // 3. Dispatch email via Nodemailer
      if (this.transporter) {
        const fromAddress = process.env.SMTP_FROM || '"FlashReserve Tickets" <tickets@flashreserve.com>';
        const info = await this.transporter.sendMail({
          from: fromAddress,
          to: userEmail,
          subject: `🎟 Confirmed: ${eventName} — Seat ${seatLabel}`,
          html: htmlReceipt,
        });

        console.log(
          `✉️ Ticket confirmation email dispatched to ${userEmail} [MessageId: ${info.messageId || 'simulated'}]`
        );

        if (nodemailer.getTestMessageUrl(info)) {
          console.log(`🔗 Preview Ethereal Email URL: ${nodemailer.getTestMessageUrl(info)}`);
        }
      }
    } catch (err) {
      console.error(`❌ Failed to send email for booking ${payload.bookingId}:`, err.message);
    }
  }
}
