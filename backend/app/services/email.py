import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger("app.email")


def send_email(to: str, subject: str, body: str) -> None:
    """Sends through SMTP. Without SMTP, development logs the message; production only warns."""
    settings = get_settings()
    if not settings.smtp_host:
        if settings.environment == "development":
            logger.warning("Email to %s\n%s\n%s", to, subject, body)
        else:
            logger.warning("Email not sent: SMTP is not configured")
        return
    message = EmailMessage()
    message["From"] = settings.smtp_from or settings.smtp_username
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as smtp:
            smtp.starttls()
            if settings.smtp_username:
                smtp.login(settings.smtp_username, settings.smtp_password)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException):
        logger.exception("Email could not be sent")
