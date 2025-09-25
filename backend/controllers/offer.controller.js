import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import playwright from "playwright";
import User from "../models/User.js"; 
import sgMail from "@sendgrid/mail";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Utility: Convert image to Base64
const imageToBase64 = (filePath) => {
  try {
    if (!fs.existsSync(filePath)) return "";
    const file = fs.readFileSync(filePath);
    const mimeType =
      path.extname(filePath) === ".png" ? "image/png" : "image/jpeg";
    return `data:${mimeType};base64,${Buffer.from(file).toString("base64")}`;
  } catch (error) {
    console.error(`❌ Error reading image file at ${filePath}:`, error);
    return "";
  }
};

export const generateAndSendOffer = async (req, res) => {
  let browser;

  try {
    const { userId, email, name } = req.body;

    if (!userId || !email || !name) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    console.log("✅ Generating offer for:", { userId, name, email });

    const date = new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    // Load HTML template
    const templatePath = path.join(__dirname, "../templates/offer.html");
    if (!fs.existsSync(templatePath)) {
      return res.status(500).json({ message: "Offer template not found" });
    }
    const offerContent = fs.readFileSync(templatePath, "utf8");

    // Replace placeholders
   // Replace placeholders
const logoBase64 = imageToBase64(
  path.resolve(__dirname, "../public/logo.png")
);
const signatureBase64 = imageToBase64(
  path.resolve(__dirname, "../public/image001.png")
);
const footerBase64 = imageToBase64(
  path.resolve(__dirname, "../public/footer.png")
);

const processedHtml = offerContent
  .replace(/src=["'].*logo\.png["']/g, `src="${logoBase64}"`)
  .replace(/src=["'].*image001\.png["']/g, `src="${signatureBase64}"`)
  .replace(/src=["'].*footer\.png["']/g, `src="${footerBase64}"`)
  .replace(/{{name}}/g, name)
  .replace(/{{date}}/g, date);




    // Generate PDF
    browser = await playwright.chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.setContent(processedHtml, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "20mm", right: "20mm", bottom: "20mm", left: "20mm" },
    });

    // ✅ Setup SendGrid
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
        email: process.env.MAIL_FROM, // must be verified in SendGrid
        name: "HR Team",
      },
      subject: `Your Offer Letter - ${name}`,
      text: `Dear ${name},\n\nPlease find your official offer letter attached.\n\nBest regards,\nHR Team`,
      html: `<p>Dear ${name},</p>
             <p>🎉 Congratulations! Please find your official offer letter attached.</p>
             <p>Best regards,<br/>HR Team</p>`,
      attachments: [
        {
          content: pdfBuffer.toString("base64"),
          filename: `Offer_Letter_${name.replace(/\s+/g, "_")}.pdf`,
          type: "application/pdf",
          disposition: "attachment",
        },
      ],
    };

    await sgMail.send(msg);

    console.log("📧 Offer letter sent successfully to:", email);

    res.status(200).json({
      success: true,
      message: "Offer letter generated and sent successfully",
    });
  } catch (error) {
    console.error("❌ Error in generateAndSendOffer:", error.response?.body || error);
    res.status(500).json({
      success: false,
      message: "Failed to generate and send offer letter",
      error: error.message,
    });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};