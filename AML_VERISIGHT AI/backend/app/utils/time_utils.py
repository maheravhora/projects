from datetime import datetime, timedelta, timezone

# India Standard Time (IST) is UTC+5:30
IST = timezone(timedelta(hours=5, minutes=30))

def get_local_now():
    """Returns the current time in IST (+05:30)"""
    return datetime.now(IST)

def get_local_date():
    """Returns the current date string in IST (+05:30)"""
    return get_local_now().date().isoformat()
