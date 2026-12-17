from datetime import date
import math
from typing import Optional

from app.ai.preprocessor import tokenize_and_normalize


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance in kilometers between two WGS84 coordinates."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def compute_location_similarity(
    loc_name_a: str,
    loc_name_b: str,
    lat_a: Optional[float] = None,
    lon_a: Optional[float] = None,
    lat_b: Optional[float] = None,
    lon_b: Optional[float] = None,
) -> float:
    """
    Compute campus location similarity in [0, 1] combining geographic distance decay
    (when coordinates exist) and location name token overlap.
    """
    tokens_a = set(tokenize_and_normalize(loc_name_a))
    tokens_b = set(tokenize_and_normalize(loc_name_b))

    if tokens_a and tokens_b:
        overlap = len(tokens_a.intersection(tokens_b))
        name_score = overlap / min(len(tokens_a), len(tokens_b))
        # Soft boost if one location string is a substring of the other
        if loc_name_a.lower().strip() in loc_name_b.lower().strip() or loc_name_b.lower().strip() in loc_name_a.lower().strip():
            name_score = max(name_score, 0.9)
    else:
        name_score = 0.0

    if lat_a is not None and lon_a is not None and lat_b is not None and lon_b is not None:
        dist_km = haversine_km(lat_a, lon_a, lat_b, lon_b)
        geo_score = math.exp(-dist_km / 0.5)  # 0.5 km characteristic campus decay
        return round(min(max((0.65 * geo_score) + (0.35 * name_score), 0.0), 1.0), 4)

    return round(min(max(name_score, 0.0), 1.0), 4)


def compute_date_similarity(date_lost: date, date_found: date) -> float:
    """
    Compute temporal proximity in [0, 1].
    Found date equal to or shortly after lost date scores highest.
    """
    delta_days = (date_found - date_lost).days
    if delta_days >= 0:
        # Decay over 10 days
        return round(math.exp(-delta_days / 10.0), 4)

    # Slight tolerance (up to 3 days) if user misremembered exact date lost
    abs_days = abs(delta_days)
    if abs_days <= 3:
        return round(0.6 * math.exp(-abs_days / 3.0), 4)
    return 0.0
