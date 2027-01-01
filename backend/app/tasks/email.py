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
RESET_TEMPLATE_NAME = "password_reset.html"
EMAIL_SUBJECT = "Vether Forex — код сброса пароля"
SMTP_TIMEOUT_SECONDS = 30
TASK_NAME = "app.tasks.email.send_password_reset_email"
MAX_RETRIES = 3
RETRY_DELAY_SECONDS = 30

jinja_env = Environment(
    loader=FileSystemLoader(str(TEMPLATES_DIR)),
    autoescape=select_autoescape(["html", "xml"]),
)


def build_text_body(username: str, code: str) -> str:
    return (
        "Vether Forex — сброс пароля\n\n"
        f"Здравствуйте, {username}!\n\n"
        f"Ваш код для сброса пароля: {code}\n"
        f"Код действует {settings.RESET_CODE_EXPIRE_MINUTES} минут.\n\n"
        "Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.\n"
    )


def build_reset_email(username: str, code: str) -> tuple[str, str]:
    template = jinja_env.get_template(RESET_TEMPLATE_NAME)
    html_body = template.render(
        username=username,
        code=code,
        expires_minutes=settings.RESET_CODE_EXPIRE_MINUTES,
        year=datetime.now(timezone.utc).year,
    )
    return html_body, build_text_body(username, code)


def build_reset_message(to_email: str, username: str, code: str) -> EmailMessage:
    html_body, text_body = build_reset_email(username, code)
    message = EmailMessage()
    message["Subject"] = EMAIL_SUBJECT
    message["From"] = settings.SMTP_FROM or settings.SMTP_USER
    message["To"] = to_email
    message.set_content(text_body)
    message.add_alternative(html_body, subtype="html")
    return message


def smtp_is_configured() -> bool:
    return bool(settings.SMTP_USER and settings.SMTP_PASSWORD)


def send_message(message: EmailMessage) -> None:
    with smtplib.SMTP(
        settings.SMTP_HOST,
        settings.SMTP_PORT,
        timeout=SMTP_TIMEOUT_SECONDS,
    ) as smtp:
        smtp.ehlo()
        smtp.starttls()
        smtp.ehlo()
        smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        smtp.send_message(message)


@celery_app.task(
    name=TASK_NAME,
    bind=True,
    max_retries=MAX_RETRIES,
    default_retry_delay=RETRY_DELAY_SECONDS,
)
def send_password_reset_email(self, to_email: str, username: str, code: str):
    if not smtp_is_configured():
        logger.warning(
            "SMTP is not configured. Password reset code for %s (%s): %s",
            username,
            to_email,
            code,
        )
        return {"sent": False, "reason": "smtp_not_configured"}

    try:
        send_message(build_reset_message(to_email, username, code))
        logger.info("Password reset email sent to %s", to_email)
        return {"sent": True}
    except Exception as exc:
        logger.exception("Failed to send password reset email to %s", to_email)
        raise self.retry(exc=exc) from exc
