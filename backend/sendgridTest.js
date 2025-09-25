import sgMail from "@sendgrid/mail";

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const msg = {
  to: "yash123.gururo@gmail.com", // 👈 test with your Gmail
  from: process.env.MAIL_FROM,      // 👈 must be verified in SendGrid
  subject: "Hello from SendGrid 🚀",
  text: "This is a test email using SendGrid + Node.js",
};

sgMail
  .send(msg)
  .then(() => {
    console.log("✅ Test email sent successfully!");
  })
  .catch((error) => {
    console.error("❌ Error sending email:", error.response?.body || error);
  });
