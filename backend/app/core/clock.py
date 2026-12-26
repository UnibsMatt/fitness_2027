from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo, available_timezones

DEFAULT_TIMEZONE = "Europe/Rome"


def today_in(timezone: str | None) -> date:
    return datetime.now(ZoneInfo(timezone or DEFAULT_TIMEZONE)).date()


def monday_of(day: date) -> date:
    return day - timedelta(days=day.weekday())


def is_timezone(name: str) -> bool:
    return name in available_timezones()
