import Agenda from "agenda";
import User from "./models/User.js";
import axios from "axios";

// ✅ Setup Agenda with MongoDB (uses same DB as your app)
const agenda = new Agenda({
  db: { address: process.env.MONGO_URI, collection: "jobs" },
});

// ✅ Define Reminder Job
agenda.define("sendReminder", async (job) => {
  const { userId, message } = job.attrs.data;

  const user = await User.findById(userId);
  if (!user || !user.number) return;

  try {
    await axios.post(
      "https://wasenderapi.com/api/send-message",
      {
        to: user.number,
        text: message,
      },
      {
        headers: {
          "Authorization": `Bearer ${process.env.WASENDER_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );
    console.log(`✅ Reminder sent to ${user.name}: ${message}`);
  } catch (err) {
    console.error("❌ Reminder send error:", err.response?.data || err.message);
  }
});

// ✅ Start Agenda
(async function () {
  await agenda.start();
  console.log("📌 Agenda started (MongoDB-based job scheduler)");
})();

export default agenda;
