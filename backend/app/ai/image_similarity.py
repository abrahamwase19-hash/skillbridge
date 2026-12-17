from pathlib import Path
from typing import Any, Dict, List, Optional
import cv2
import numpy as np


def _compute_ahash(gray_img: np.ndarray, hash_size: int = 8) -> str:
    resized = cv2.resize(gray_img, (hash_size, hash_size), interpolation=cv2.INTER_AREA)
    mean_val = resized.mean()
    bits = (resized > mean_val).flatten()
    bit_str = "".join("1" if b else "0" for b in bits)
    return f"{int(bit_str, 2):016x}"


def _ahash_similarity(hex_a: str, hex_b: str) -> float:
    if not hex_a or not hex_b or len(hex_a) != len(hex_b):
        return 0.0
    xor_val = int(hex_a, 16) ^ int(hex_b, 16)
    hamming = bin(xor_val).count("1")
    total_bits = len(hex_a) * 4
    return max(0.0, 1.0 - (hamming / total_bits))


def extract_image_features(image_bytes: bytes) -> Optional[Dict[str, Any]]:
    """
    Extract compact OpenCV visual features from image bytes:
    - Normalized 3D HSV color histogram (6x6x4 = 144 bins)
    - Sobel gradient orientation histogram (8 bins)
    - 64-bit average perceptual hash (aHash)
    """
    np_arr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    if img is None:
        return None

    resized = cv2.resize(img, (256, 256), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(resized, cv2.COLOR_BGR2HSV)
    hist = cv2.calcHist([hsv], [0, 1, 2], None, [6, 6, 4], [0, 180, 0, 256, 0, 256])
    hist = cv2.normalize(hist, hist).flatten()

    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    mag, ang = cv2.cartToPolar(gx, gy, angleInDegrees=True)
    edge_hist, _ = np.histogram(ang, bins=8, range=(0, 360), weights=mag)
    norm_edge = np.linalg.norm(edge_hist)
    if norm_edge > 0:
        edge_hist = edge_hist / norm_edge

    ahash = _compute_ahash(gray)

    return {
        "hsv_hist": [round(float(x), 6) for x in hist],
        "edge_hist": [round(float(x), 6) for x in edge_hist],
        "ahash": ahash,
    }


def _cosine_vec(a: List[float], b: List[float]) -> float:
    va = np.array(a, dtype=np.float32)
    vb = np.array(b, dtype=np.float32)
    if va.shape != vb.shape or va.size == 0:
        return 0.0
    denom = float(np.linalg.norm(va) * np.linalg.norm(vb))
    if denom == 0.0:
        return 0.0
    return float(np.clip(np.dot(va, vb) / denom, 0.0, 1.0))


def _orb_similarity_from_paths(path_a: Optional[str], path_b: Optional[str]) -> Optional[float]:
    if not path_a or not path_b:
        return None
    pa, pb = Path(path_a), Path(path_b)
    if not pa.is_file() or not pb.is_file():
        return None
    img_a = cv2.imread(str(pa), cv2.IMREAD_GRAYSCALE)
    img_b = cv2.imread(str(pb), cv2.IMREAD_GRAYSCALE)
    if img_a is None or img_b is None:
        return None

    orb = cv2.ORB_create(nfeatures=300)
    kp1, des1 = orb.detectAndCompute(img_a, None)
    kp2, des2 = orb.detectAndCompute(img_b, None)
    if des1 is None or des2 is None or len(kp1) == 0 or len(kp2) == 0:
        return 0.0

    bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
    matches = bf.match(des1, des2)
    good = [m for m in matches if m.distance < 55]
    denom = max(min(len(kp1), len(kp2)), 1)
    return float(np.clip(len(good) / (denom * 0.4), 0.0, 1.0))


def compute_image_similarity(
    features_a: Optional[Dict[str, Any]],
    features_b: Optional[Dict[str, Any]],
    local_path_a: Optional[str] = None,
    local_path_b: Optional[str] = None,
) -> float:
    """
    Compute visual similarity in [0, 1] using OpenCV HSV color histogram correlation,
    gradient orientation similarity, perceptual hash distance, and ORB keypoints if available.
    """
    if not features_a or not features_b:
        return 0.0

    hsv_sim = _cosine_vec(features_a.get("hsv_hist", []), features_b.get("hsv_hist", []))
    edge_sim = _cosine_vec(features_a.get("edge_hist", []), features_b.get("edge_hist", []))
    hash_sim = _ahash_similarity(features_a.get("ahash", ""), features_b.get("ahash", ""))

    orb_sim = _orb_similarity_from_paths(local_path_a, local_path_b)
    if orb_sim is not None:
        score = (0.45 * hsv_sim) + (0.20 * edge_sim) + (0.15 * hash_sim) + (0.20 * orb_sim)
    else:
        score = (0.55 * hsv_sim) + (0.25 * edge_sim) + (0.20 * hash_sim)

    return round(float(np.clip(score, 0.0, 1.0)), 4)
