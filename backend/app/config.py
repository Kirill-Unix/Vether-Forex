from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int

    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""
    RESET_CODE_EXPIRE_MINUTES: int = 15
    FRONTEND_URL: str = "http://localhost:5173"

    REDIS_URL: str = ""

    class Config:
        env_file = ".env"


settings = Settings()
