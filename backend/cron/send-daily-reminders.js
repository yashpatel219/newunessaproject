import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import { sendWhatsAppMessage } from '../services/whatsappService.js';
import { sendNotificationEmail } from '../services/emailService.js';
dotenv.config({ path: '../../.env' });

import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// load the .env that lives inside backend/
dotenv.config({ path: path.join(__dirname, "../.env") });

console.log("Loaded ENV values:", {
  MONGO_URI: process.env.MONGO_URI ? "✅" : "❌",
  WHATSAPP_API_KEY: process.env.WHATSAPP_API_KEY ? "✅" : "❌",
  WHATSAPP_DEVICE_ID: process.env.WHATSAPP_DEVICE_ID ? "✅" : "❌",
  ADMIN_EMAIL: process.env.ADMIN_EMAIL ? "✅" : "❌",
});


const MONGO_URI = process.env.MONGO_URI;



// Helper function to calculate date ranges
const getTargetDateRange = (daysAgo) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfDay = new Date(today);
  startOfDay.setDate(today.getDate() - daysAgo);
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(startOfDay.getDate() + 1);
  return { startOfDay, endOfDay };
};
// --- Reminder Functions for Inactive Users (amount = 0) ---
const sendDay7Reminder = async () => {
  console.log("Checking: Day 7 Inactive Reminders...");
  const { startOfDay, endOfDay } = getTargetDateRange(7);
  const users = await User.find({
    amount: 0,
    generatedAt: { $gte: startOfDay, $lt: endOfDay }
  });
  for (const user of users) {
    const message = `:clap: Well done on completing your first week, ${user.name}!\n\nRemember: Fundraising is about sharing stories that inspire action.\nStart with your first circle — friends, family, and college contacts.\n\n:bulb: Tip: Post on your WhatsApp Status & Instagram Stories with a short message like:\n“I’m fundraising with Unessa Foundation to support education for underprivileged children. Join me in making a difference!”\n\nYou can join the weekly induction meeting to revise and gain more insights on fundraising. Meeting link will on your Volunteer dashboard.`;
    await sendWhatsAppMessage(user.number, message);
  }
  return users.length;
};
const sendDay14Reminder = async () => {
  console.log("Checking: Day 14 Inactive Reminders...");
  const { startOfDay, endOfDay } = getTargetDateRange(14);
  const users = await User.find({
    amount: 0,
    generatedAt: { $gte: startOfDay, $lt: endOfDay }
  });
  for (const user of users) {
    const message = `Hey ${user.name}, you’ve reached the halfway mark of your internship! :checkered_flag:\n\nNow’s a good time to:\n:white_check_mark: Review your progress\n:white_check_mark: Reconnect with friends who showed interest but haven’t donated\n:white_check_mark: Set a mini-goal for the next 7 days\n\nYou’re working towards amazing rewards (Certificate, Stipend, LinkedIn recommendation & more :medal:).\nLet’s push forward — you’ve got this! :muscle:`;
    await sendWhatsAppMessage(user.number, message);
  }
  return users.length;
};
const sendDay21Reminder = async () => {
  console.log("Checking: Day 21 Inactive Reminders...");
  const { startOfDay, endOfDay } = getTargetDateRange(21);
  const users = await User.find({
    amount: 0,
    generatedAt: { $gte: startOfDay, $lt: endOfDay }
  });
  for (const user of users) {
    const message = `Hi ${user.name}, welcome to Week 3! :star2:\n\nThis week, focus on expanding beyond your close circle — share your story on LinkedIn, Instagram, or college groups.\n\n:bulb: Reminder: The more visibility you create, the closer you get to ICON level rewards :fire:\n\nKeep shining — you’re not just raising funds, you’re inspiring change! :blue_heart:`;
    await sendWhatsAppMessage(user.number, message);
  }
  return users.length;
};
const sendDay28Reminder = async () => {
  console.log("Checking: Day 28 Inactive Reminders...");
  const { startOfDay, endOfDay } = getTargetDateRange(28);
  const users = await User.find({
    amount: 0,
    generatedAt: { $gte: startOfDay, $lt: endOfDay }
  });
  for (const user of users) {
    const message = `Hi ${user.name}, just few days to go in your fundraising internship! :rocket:\n\nNow’s the time for a strong finish:\n:point_right: Send a thank-you message to existing donors.\n:point_right: Follow up with pending contacts.\n:point_right: Share a final “countdown” update on your social media.\n\nRemember, every rupee raised goes directly to support children’s education :books:\nLet’s end this on a high note :gem:`;
    await sendWhatsAppMessage(user.number, message);
  }
  return users.length;
};
// --- Notification for Internship Completion ---
const sendDay30CompletionMessage = async () => {
  console.log("Checking: Day 30 Completion Messages...");
  const { startOfDay, endOfDay } = getTargetDateRange(30);
  const users = await User.find({
    generatedAt: { $gte: startOfDay, $lt: endOfDay }
  });
  for (const user of users) {
    const message = `:tada: Congratulations ${user.name}! :tada:\n\nYou’ve successfully completed your 30-day Fundraising Internship with Unessa Foundation.\n\nYour dedication has created real impact :blue_heart:.\nYou will be receiving your Certificate of Completion, along with rewards based on your performance tier within 30 days of internship completion:\n:sparkles: VIBE / MOMENTUM / CATALYST / ICON\n\nWe’re proud of you — you’ve proven that one person can truly transform lives. :earth_africa:`;
    await sendWhatsAppMessage(user.number, message);
  }
  return users.length;
};
// --- NEW: Weekly Update for Active Fundraisers (amount > 0) ---
const sendWeeklyActiveUpdate = async () => {
  console.log("Checking: Weekly Active Fundraiser Updates...");
  let totalSent = 0;
  // Check for users at day 7, 14, 21, and 28
  for (const week of [7, 14, 21, 28]) {
    const { startOfDay, endOfDay } = getTargetDateRange(week);
    const users = await User.find({
      amount: { $gt: 0 }, // Find users who HAVE raised funds
      generatedAt: { $gte: startOfDay, $lt: endOfDay }
    });
    for (const user of users) {
      const message = `:star2: Hi ${user.name},\n\nCongratulations! :tada: You’ve successfully raised ₹${user.amount} in funds till now :clap: — an incredible contribution that makes a real difference.\n\nYour effort and commitment are truly inspiring. :muscle: Let’s keep the momentum going and strive for even more impact together! :raised_hands::sparkles:\n\nGrateful for your support :sparkling_heart:`;
      await sendWhatsAppMessage(user.number, message);
    }
    totalSent += users.length;
  }
  return totalSent;
};
// --- Main Execution Function ---
const run = async () => {
  const summary = {
    startTime: new Date(),
    notificationsSent: {},
    error: null,
  };
  try {
    console.log("Connecting to database...");
    await mongoose.connect(MONGO_URI);
    console.log("Database connected. Starting notification checks...");
    summary.notificationsSent.day7Inactive = await sendDay7Reminder();
    summary.notificationsSent.day14Inactive = await sendDay14Reminder();
    summary.notificationsSent.day21Inactive = await sendDay21Reminder();
    summary.notificationsSent.day28Inactive = await sendDay28Reminder();
    summary.notificationsSent.day30Completion = await sendDay30CompletionMessage();
    summary.notificationsSent.weeklyActive = await sendWeeklyActiveUpdate();
  } catch (err) {
    console.error("An error occurred during the cron job:", err);
    summary.error = err;
    throw err;
  } finally {
    console.log("All checks complete. Disconnecting from database.");
    await mongoose.disconnect();
    if (summary.error) {
      const errorHtml = `
        <h1>Unessa Daily Notification Cron Job FAILED</h1>
        <p>The job failed at ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.</p>
        <p><b>Error:</b></p>
        <pre>${summary.error.stack}</pre>
      `;
      await sendNotificationEmail(':x: CRON JOB FAILED: Daily Notifications', errorHtml);
    } else {
      const duration = (new Date() - summary.startTime) / 1000;
      const successHtml = `
        <h1>:white_check_mark: Unessa Daily Notification Cron Job Succeeded</h1>
        <p>The job completed successfully at ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.</p>
        <p>Total duration: ${duration.toFixed(2)} seconds.</p>
        <h3>Summary of Notifications Sent:</h3>
        <ul>
          <li>Day 7 Inactive Reminders: <strong>${summary.notificationsSent.day7Inactive}</strong></li>
          <li>Day 14 Inactive Reminders: <strong>${summary.notificationsSent.day14Inactive}</strong></li>
          <li>Day 21 Inactive Reminders: <strong>${summary.notificationsSent.day21Inactive}</strong></li>
          <li>Day 28 Inactive Reminders: <strong>${summary.notificationsSent.day28Inactive}</strong></li>
          <li>Day 30 Completion Messages: <strong>${summary.notificationsSent.day30Completion}</strong></li>
          <li>Weekly Active Updates: <strong>${summary.notificationsSent.weeklyActive}</strong></li>
        </ul>
      `;
      await sendNotificationEmail(':white_check_mark: Cron Job Success: Daily Notifications', successHtml);
    }
  }
};
run().catch(err => {
  console.error("Top-level execution error in cron job script:", err);
  process.exit(1);
});