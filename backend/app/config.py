from dataclasses import dataclass, field
import os
from urllib.parse import urlparse


def valid_origin(value: str) -> bool:
    parsed = urlparse(value)
    return (
        bool(parsed.hostname)
        and not parsed.username
        and not parsed.password
        and parsed.path in ("", "/")
        and not parsed.query
        and not parsed.fragment
        and (
            parsed.scheme == "https"
            or (parsed.scheme == "http" and parsed.hostname in ("localhost", "127.0.0.1"))
        )
    )


@dataclass(frozen=True)
class Settings:
    cloud_url: str
    publishable_key: str
    allowed_origins: tuple[str, ...]
    mongodb_uri: str = field(default="", repr=False)
    mongodb_database: str = "edunexus"

    def __post_init__(self) -> None:
        if not valid_origin(self.cloud_url):
            raise ValueError("Configure a secure, externally reachable Cloud API origin.")
        if not self.publishable_key.startswith("sb_publishable_"):
            raise ValueError("Configure the existing publishable key, never a secret key.")
        if not self.allowed_origins or any(not valid_origin(origin) for origin in self.allowed_origins):
            raise ValueError("Configure exact ALLOWED_ORIGINS; wildcard origins are not accepted.")
        if self.mongodb_uri and not (
            self.mongodb_uri.startswith("mongodb+srv://") or self.mongodb_uri.startswith("mongodb://")
        ):
            raise ValueError("Configure a valid MongoDB connection string (mongodb+srv:// or mongodb://).")
        if not self.mongodb_database or any(char in self.mongodb_database for char in '/\\. "$\x00'):
            raise ValueError("Configure a valid MongoDB database name.")

    @classmethod
    def from_env(cls) -> "Settings":
        try:
            from dotenv import load_dotenv
            from pathlib import Path
            backend_env = Path(__file__).resolve().parent.parent / ".env"
            if backend_env.is_file():
                load_dotenv(backend_env)
            root_env = Path(__file__).resolve().parent.parent.parent / ".env"
            if root_env.is_file():
                load_dotenv(root_env)
        except ImportError:
            pass
        raw_origins = os.environ.get("ALLOWED_ORIGINS", "")
        origins = tuple(
            origin.strip().rstrip("/")
            for origin in raw_origins.split(",")
            if origin.strip()
        )
        if not origins:
            origins = ("http://localhost:8080", "http://127.0.0.1:8080")
        return cls(
            cloud_url=os.environ.get("SUPABASE_URL", "").rstrip("/"),
            publishable_key=os.environ.get("SUPABASE_PUBLISHABLE_KEY", ""),
            allowed_origins=origins,
            mongodb_uri=os.environ.get("MONGODB_URI", ""),
            mongodb_database=os.environ.get("MONGODB_DATABASE", "edunexus"),
        )