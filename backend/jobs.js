// jobs.js
import Agenda from "agenda";
import User from "./models/User.js";
import axios from "axios";

const agenda = new Agenda({ db: { address: process.env.MONGO_URI } });

// ✅ Define reminder job
agenda.define("send reminder", async (job) => {
  const { userId, message } = job.attrs.data;
  const user = await User.findById(userId);
  if (!user || !user.number) return;

  try {
    const res = await axios.post(
      "https://wasenderapi.com/api/send-message",
      {
        to: user.number,
        text: message,
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.WASENDER_API_KEY}`,
        },
      }
    );
    console.log("✅ Reminder sent:", res.data);
  } catch (err) {
    console.error("❌ Reminder send error:", err.response?.data || err.message);
  }
});

// ✅ Function to schedule reminders
export const scheduleReminders = async (userId) => {
  await agenda.start();

  await agenda.schedule("in 1 day", "send reminder", {
    userId,
    message: "⏳ Please complete the quiz and download your letter.",
  });

  await agenda.schedule("in 7 days", "send reminder", {
    userId,
    message: "💡 It’s been 7 days and no payment detected. Please complete your payment.",
  });

  await agenda.schedule("in 14 days", "send reminder", {
    userId,
    message: "⚠️ Reminder: Payment still pending after 14 days.",
  });

  await agenda.schedule("in 21 days", "send reminder", {
    userId,
    message: "🔔 Reminder: 21 days passed, payment is still pending.",
  });

  await agenda.schedule("in 28 days", "send reminder", {
    userId,
    message: "⏰ Reminder: Last call before certificate release!",
  });

  await agenda.schedule("in 30 days", "send reminder", {
    userId,
    message: "🎓 Your internship is complete. Download your certificate now!",
  });
};

export default agenda;
