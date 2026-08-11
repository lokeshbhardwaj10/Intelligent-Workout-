const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verify connection on startup
transporter.verify((err) => {
  if (err) console.error('Email service error:', err.message);
  else console.log('✅ Email service ready');
});

// ── Email templates ───────────────────────────────────────────────────────────

const bookingConfirmedTemplate = (user, booking, center) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; }
    .header { background: #111827; padding: 32px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .header p { color: #9ca3af; margin: 8px 0 0; }
    .body { padding: 32px; }
    .greeting { font-size: 18px; color: #111827; margin-bottom: 16px; }
    .card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0; }
    .card-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
    .card-row:last-child { border-bottom: none; }
    .label { color: #6b7280; font-size: 14px; }
    .value { color: #111827; font-size: 14px; font-weight: 600; }
    .badge { background: #dcfce7; color: #16a34a; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .surge { background: #fef3c7; color: #d97706; padding: 4px 12px; border-radius: 20px; font-size: 12px; }
    .footer { background: #f9fafb; padding: 24px; text-align: center; color: #9ca3af; font-size: 12px; }
    .btn { display: inline-block; background: #111827; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚡ FlipFit+</h1>
      <p>Smarter Workouts</p>
    </div>
    <div class="body">
      <p class="greeting">Hey ${user.name}, your slot is confirmed! 🎉</p>
      <p style="color: #6b7280;">Here are your booking details:</p>
      
      <div class="card">
        <div class="card-row">
          <span class="label">Center</span>
          <span class="value">${center.name}</span>
        </div>
        <div class="card-row">
          <span class="label">Date</span>
          <span class="value">${new Date(booking.date).toDateString()}</span>
        </div>
        <div class="card-row">
          <span class="label">Time</span>
          <span class="value">${booking.slotStartTime} – ${booking.slotEndTime}</span>
        </div>
        <div class="card-row">
          <span class="label">Price Paid</span>
          <span class="value">₹${booking.pricePaid}</span>
        </div>
        <div class="card-row">
          <span class="label">Membership</span>
          <span class="value"><span class="badge">${booking.userType.toUpperCase()}</span></span>
        </div>
        <div class="card-row">
          <span class="label">Booking ID</span>
          <span class="value" style="font-size:12px;">${booking._id}</span>
        </div>
      </div>

      <p style="color: #6b7280; font-size: 14px;">
        ⚠️ Please check in within <strong>15 minutes</strong> of your slot start time. 
        Unchecked bookings are automatically cancelled.
      </p>

      <p style="color: #6b7280; font-size: 14px;">
        You can cancel up to <strong>2 hours before</strong> your slot starts.
      </p>
    </div>
    <div class="footer">
      <p>© 2026 FlipFit+. All rights reserved.</p>
      <p>This email was sent to ${user.email}</p>
    </div>
  </div>
</body>
</html>
`;

const bookingCancelledTemplate = (user, booking, center) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; }
    .header { background: #7f1d1d; padding: 32px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .header p { color: #fca5a5; margin: 8px 0 0; }
    .body { padding: 32px; }
    .card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0; }
    .card-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
    .card-row:last-child { border-bottom: none; }
    .label { color: #6b7280; font-size: 14px; }
    .value { color: #111827; font-size: 14px; font-weight: 600; }
    .footer { background: #f9fafb; padding: 24px; text-align: center; color: #9ca3af; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚡ FlipFit+</h1>
      <p>Booking Cancelled</p>
    </div>
    <div class="body">
      <p style="font-size: 18px; color: #111827;">Hey ${user.name}, your booking has been cancelled.</p>
      <p style="color: #6b7280;">Here are the details of the cancelled booking:</p>
      
      <div class="card">
        <div class="card-row">
          <span class="label">Center</span>
          <span class="value">${center.name}</span>
        </div>
        <div class="card-row">
          <span class="label">Date</span>
          <span class="value">${new Date(booking.date).toDateString()}</span>
        </div>
        <div class="card-row">
          <span class="label">Time</span>
          <span class="value">${booking.slotStartTime} – ${booking.slotEndTime}</span>
        </div>
        <div class="card-row">
          <span class="label">Amount</span>
          <span class="value">₹${booking.pricePaid}</span>
        </div>
      </div>

      <p style="color: #6b7280; font-size: 14px;">
        If you didn't cancel this booking, please contact support immediately.
      </p>
    </div>
    <div class="footer">
      <p>© 2026 FlipFit+. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

const expiryWarningTemplate = (user, booking, center) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; }
    .header { background: #78350f; padding: 32px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .header p { color: #fcd34d; margin: 8px 0 0; }
    .body { padding: 32px; }
    .alert { background: #fef3c7; border: 1px solid #fcd34d; border-radius: 8px; padding: 16px; margin: 16px 0; }
    .card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0; }
    .card-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
    .card-row:last-child { border-bottom: none; }
    .label { color: #6b7280; font-size: 14px; }
    .value { color: #111827; font-size: 14px; font-weight: 600; }
    .footer { background: #f9fafb; padding: 24px; text-align: center; color: #9ca3af; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚡ FlipFit+</h1>
      <p>⏰ Your slot starts in 10 minutes!</p>
    </div>
    <div class="body">
      <p style="font-size: 18px; color: #111827;">Hey ${user.name}, heads up!</p>
      
      <div class="alert">
        ⚠️ Your slot at <strong>${center.name}</strong> starts in 
        <strong>10 minutes</strong>. Check in on time to avoid 
        automatic cancellation.
      </div>

      <div class="card">
        <div class="card-row">
          <span class="label">Center</span>
          <span class="value">${center.name}</span>
        </div>
        <div class="card-row">
          <span class="label">Time</span>
          <span class="value">${booking.slotStartTime} – ${booking.slotEndTime}</span>
        </div>
        <div class="card-row">
          <span class="label">Address</span>
          <span class="value">${center.address}</span>
        </div>
      </div>

      <p style="color: #6b7280; font-size: 14px;">
        You have <strong>15 minutes</strong> after the slot starts to check in. 
        After that your booking will be automatically cancelled.
      </p>
    </div>
    <div class="footer">
      <p>© 2026 FlipFit+. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

// ── Send functions ────────────────────────────────────────────────────────────

const sendBookingConfirmation = async (user, booking, center) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user.email,
      subject: `✅ Booking Confirmed — ${center.name} at ${booking.slotStartTime}`,
      html: bookingConfirmedTemplate(user, booking, center),
    });
    console.log(`📧 Confirmation email sent to ${user.email}`);
  } catch (err) {
    console.error('Failed to send confirmation email:', err.message);
  }
};

const sendBookingCancellation = async (user, booking, center) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user.email,
      subject: `❌ Booking Cancelled — ${center.name} at ${booking.slotStartTime}`,
      html: bookingCancelledTemplate(user, booking, center),
    });
    console.log(`📧 Cancellation email sent to ${user.email}`);
  } catch (err) {
    console.error('Failed to send cancellation email:', err.message);
  }
};

const sendExpiryWarning = async (user, booking, center) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user.email,
      subject: `⏰ Your slot starts in 10 minutes — ${center.name}`,
      html: expiryWarningTemplate(user, booking, center),
    });
    console.log(`📧 Expiry warning sent to ${user.email}`);
  } catch (err) {
    console.error('Failed to send expiry warning:', err.message);
  }
};

module.exports = {
  sendBookingConfirmation,
  sendBookingCancellation,
  sendExpiryWarning,
};