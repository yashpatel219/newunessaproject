import cron from "node-cron";
import { exec } from "child_process";

// Run at 9:00 AM IST daily
cron.schedule("0 9 * * *", () => {
  console.log("Running daily reminder job...");
  exec("node backend/cron/send-daily-reminders.js", (err, stdout, stderr) => {
    if (err) {
      console.error("Error running cron script:", err);
      return;
    }
    console.log(stdout);
    if (stderr) console.error(stderr);
  });
}, {
  timezone: "Asia/Kolkata"  // important for IST
});
