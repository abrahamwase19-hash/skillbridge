from email.message import EmailMessage
import logging
import smtplib

from app.core.config import settings

logger = logging.getLogger(__name__)


def send_password_reset_email(recipient_email: str, full_name: str, reset_token: str) -> bool:
    """Send a password reset email via SMTP, or log a dev notice when SMTP is unconfigured."""
    reset_url = f"{settings.FRONTEND_URL.rstrip('/')}/login"

    if not settings.SMTP_HOST.strip():
        if settings.ENVIRONMENT.lower().strip() != "production":
            logger.info(
                "SMTP_HOST is not configured. Password reset token for %s: %s (use on %s)",
                recipient_email,
                reset_token,
                reset_url,
            )
        else:
            logger.warning("SMTP_HOST is not configured; cannot send password reset email.")
        return False

    msg = EmailMessage()
    msg["Subject"] = "FindBack Password Reset Instructions"
    msg["From"] = settings.SMTP_FROM_EMAIL
    msg["To"] = recipient_email
    msg.set_content(
        f"Hello {full_name},\n\n"
        "A password reset was requested for your FindBack account.\n\n"
        f"Reset Token: {reset_token}\n"
        f"Sign-in / Reset Page: {reset_url}\n\n"
        f"This token expires in {settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes.\n"
        "If you did not request this change, you can safely ignore this email.\n"
    )

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception:
        logger.exception("Failed to send password reset email to %s", recipient_email)
        return False
