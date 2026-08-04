import { Injectable, Logger } from "@nestjs/common";
import * as nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { PrismaService } from "../../prisma/prisma.service";

interface SendArgs {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * SMTP mail delivery.
 *
 * Connection details come from the company's Email Settings, but the password
 * is read from the environment (SMTP_PASSWORD) rather than the database —
 * Settings stores only a reference to where the secret lives, never the secret
 * itself.
 *
 * When SMTP isn't configured the service logs the message instead of sending.
 * That keeps development usable and makes a misconfigured production deploy
 * obvious in the logs rather than silently dropping mail.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;
  private cachedForCompany: string | null = null;

  constructor(private prisma: PrismaService) {}

  get isConfigured() {
    return !!process.env.SMTP_PASSWORD;
  }

  private async getTransporter(companyId: string): Promise<Transporter | null> {
    if (!this.isConfigured) return null;
    if (this.transporter && this.cachedForCompany === companyId) return this.transporter;

    const settings = await this.prisma.client.emailSettings.findUnique({ where: { companyId } });
    if (!settings?.host) {
      this.logger.warn("No SMTP host configured in Settings > Email — cannot send mail.");
      return null;
    }

    this.transporter = nodemailer.createTransport({
      host: settings.host,
      port: settings.port,
      secure: settings.port === 465, // implicit TLS on 465, STARTTLS elsewhere
      auth: { user: settings.username, pass: process.env.SMTP_PASSWORD },
      requireTLS: settings.tls,
    });
    this.cachedForCompany = companyId;
    return this.transporter;
  }

  async send(companyId: string, args: SendArgs): Promise<{ sent: boolean; reason?: string }> {
    const transporter = await this.getTransporter(companyId);

    if (!transporter) {
      // Logged, not thrown: a broken mail server shouldn't take down password
      // reset entirely, and in dev this is the expected path.
      this.logger.warn(
        `[MAIL NOT SENT — SMTP unconfigured] To: ${args.to} | Subject: ${args.subject}\n${args.text ?? args.html}`,
      );
      return { sent: false, reason: "SMTP is not configured" };
    }

    const settings = await this.prisma.client.emailSettings.findUnique({ where: { companyId } });

    try {
      await transporter.sendMail({
        from: `"${settings?.fromName ?? "Invergis HRMS"}" <${settings?.fromAddress ?? settings?.username}>`,
        to: args.to,
        subject: args.subject,
        text: args.text,
        html: args.html,
      });
      this.logger.log(`Mail sent to ${args.to}: ${args.subject}`);
      return { sent: true };
    } catch (err: any) {
      this.logger.error(`Mail failed to ${args.to}: ${err?.message}`);
      return { sent: false, reason: err?.message ?? "Unknown SMTP error" };
    }
  }

  /** Verifies SMTP credentials without sending anything — backs the
   *  "Test connection" button in Settings. */
  async verify(companyId: string): Promise<{ ok: boolean; message: string }> {
    if (!this.isConfigured) {
      return { ok: false, message: "SMTP_PASSWORD is not set in the environment." };
    }
    const transporter = await this.getTransporter(companyId);
    if (!transporter) return { ok: false, message: "No SMTP host configured in Settings > Email." };

    try {
      await transporter.verify();
      return { ok: true, message: "SMTP connection verified successfully." };
    } catch (err: any) {
      return { ok: false, message: err?.message ?? "Connection failed." };
    }
  }
}
