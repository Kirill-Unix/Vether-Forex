import logging
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, select_autoescape

from app.celery_app import celery_app
from app.config import settings

logger = logging.getLogger(__name__)

TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates"
jinja_env = Environment(
    loader=FileSystemLoader(str(TEMPLATES_DIR)),
    autoescape=select_autoescape(["html", "xml"]),
)


def build_reset_email(username: str, code: str):
    template = jinja_env.get_template("password_reset.html")
    html_body = template.render(
        username=username,
        code=code,
        expires_minutes=settings.RESET_CODE_EXPIRE_MINUTES,
        year=datetime.now(timezone.utc).year,
    )
    text_body = (
        f"Vether Forex — сброс пароля\n\n"
        f"Здравствуйте, {username}!\n\n"
        f"Ваш код для сброса пароля: {code}\n"
        f"Код действует {settings.RESET_CODE_EXPIRE_MINUTES} минут.\n\n"
        f"Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.\n"
    )
    return html_body, text_body


@celery_app.task(
    name="app.tasks.email.send_password_reset_email",
    bind=True,
    max_retries=3,
    default_retry_delay=30,
)
def send_password_reset_email(self, to_email: str, username: str, code: str):
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning(
            "SMTP is not configured. Password reset code for %s (%s): %s",
            username,
            to_email,
            code,
        )
        return {"sent": False, "reason": "smtp_not_configured"}

    html_body, text_body = build_reset_email(username, code)

    message = EmailMessage()
    message["Subject"] = "Vether Forex — код сброса пароля"
    message["From"] = settings.SMTP_FROM or settings.SMTP_USER
    message["To"] = to_email
    message.set_content(text_body)
    message.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=30) as smtp:
            smtp.ehlo()
            smtp.starttls()
            smtp.ehlo()
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            smtp.send_message(message)
        logger.info("Password reset email sent to %s", to_email)
        return {"sent": True}
    except Exception as exc:
        logger.exception("Failed to send password reset email to %s", to_email)
        raise self.retry(exc=exc)
