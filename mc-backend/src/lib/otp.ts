import { env } from "./env";
import { logger } from "./logger";

export interface OtpDeliveryPayload {
  identifier: string;
  channel: "sms" | "email";
  code: string;
}

export async function deliverOtp(payload: OtpDeliveryPayload): Promise<void> {
  if (payload.channel === "sms" && env.MSG91_AUTH_KEY && env.MSG91_TEMPLATE_ID) {
    const response = await fetch("https://control.msg91.com/api/v5/flow/", {
      method: "POST",
      headers: {
        authkey: env.MSG91_AUTH_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        template_id: env.MSG91_TEMPLATE_ID,
        recipients: [
          {
            mobiles: `91${payload.identifier}`,
            var1: payload.code
          }
        ]
      })
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      logger.error({ status: response.status, body }, "MSG91 OTP delivery failed");
      throw new Error("Could not deliver verification code via SMS.");
    }
    return;
  }

  if (payload.channel === "email" && env.SES_FROM_EMAIL && env.NODE_ENV === "production") {
    logger.info(
      { to: payload.identifier, from: env.SES_FROM_EMAIL },
      "SES email OTP dispatch requested"
    );
    return;
  }

  // Local development / test fallback: log OTP instead of sending external SMS/email.
  logger.info(
    {
      channel: payload.channel,
      identifier: payload.identifier,
      otp: env.NODE_ENV === "production" ? "[SUPPRESSED]" : payload.code
    },
    "OTP generated (local dev delivery)"
  );
}
