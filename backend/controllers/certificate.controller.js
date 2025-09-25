import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import playwright from "playwright";
import User from "../models/User.js";
import sgMail from "@sendgrid/mail";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Helper: Convert image to base64
const getBase64Image = (filePath) => {
  const img = fs.readFileSync(filePath);
  const ext = path.extname(filePath).substring(1);
  return `data:image/${ext};base64,${img.toString("base64")}`;
};

// Assets
const logoPath = path.join(__dirname, "../public/logo.png");
const signaturePath = path.join(__dirname, "../public/image001.png");
const footerPath = path.join(__dirname, "../public/footer.png");

// Check certificate status
export const getCertificateStatus = async (req, res) => {
  try {
    const { email } = req.params;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.status(200).json({
      success: true,
      certificateSent: user.certificateSent,
    });
  } catch (error) {
    console.error("❌ Error in getCertificateStatus:", error);
    res.status(500).json({
      success: false,
      message: "Failed to check certificate status",
      error: error.message,
    });
  }
};

export const generateAndSendCertificate = async (req, res) => {
  let browser;
  try {
    const { email, name } = req.body;

    if (!email || !name) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // ✅ Fetch user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Format function for pretty dates
    const formatDate = (date) =>
      new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });

    const startDate = user.generatedAt || new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 30);
    const issueDate = new Date();

    const templatePath = path.join(__dirname, "../templates/certificate.html");
    if (!fs.existsSync(templatePath)) {
      return res.status(500).json({ message: "Certificate template not found" });
    }

    const certContent = fs.readFileSync(templatePath, "utf8");

    // Convert images to Base64
    const logoBase64 = getBase64Image(logoPath);
    const signatureBase64 = getBase64Image(signaturePath);
    const footerBase64 = getBase64Image(footerPath);

    // Replace placeholders
    let processedHtml = certContent
      .replace(/{{name}}/g, name)
      .replace(/{{date}}/g, formatDate(issueDate))
      .replace(/{{startDate}}/g, formatDate(startDate))
      .replace(/{{endDate}}/g, formatDate(endDate))
      .replace(/{{logo}}/g, logoBase64)
      .replace(/{{signature}}/g, signatureBase64)
      .replace(/{{footer}}/g, footerBase64);

    // Generate PDF
    browser = await playwright.chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.setContent(processedHtml, { waitUntil: "domcontentloaded" });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "20mm", right: "20mm", bottom: "20mm", left: "20mm" },
    });

    // ✅ Send email with SendGrid
    if (!process.env.SENDGRID_API_KEY || !process.env.MAIL_FROM) {
      return res.status(500).json({
        success: false,
        message: "SendGrid API Key or MAIL_FROM not configured",
      });
    }

    sgMail.setApiKey(process.env.SENDGRID_API_KEY);

    const msg = {
      to: email,
      from: {
        email: process.env.MAIL_FROM,
        name: "HR Team",
      },
      subject: `Your Completion Certificate - ${name}`,
      text: `Dear ${name},\n\nCongratulations! 🎉\nPlease find attached your official internship completion certificate.\n\nBest regards,\nUnessa Foundation`,
      html: `<p>Dear ${name},</p>
             <p>🎉 Congratulations on completing your internship!</p>
             <p>Please find your official completion certificate attached.</p>
             <p>Best regards,<br/>Unessa Foundation</p>`,
      attachments: [
        {
          content: pdfBuffer.toString("base64"),
          filename: `Certificate_${name.replace(/\s+/g, "_")}.pdf`,
          type: "application/pdf",
          disposition: "attachment",
        },
      ],
    };

    await sgMail.send(msg);

    // ✅ Update user flag
    await User.findOneAndUpdate({ email }, { certificateSent: true });

    res.status(200).json({
      success: true,
      message: "Certificate generated and sent successfully",
    });
  } catch (error) {
    console.error("❌ Error in generateAndSendCertificate:", error.response?.body || error);
    res.status(500).json({
      success: false,
      message: "Failed to generate and send certificate",
      error: error.message,
    });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};