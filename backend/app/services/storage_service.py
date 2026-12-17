from io import BytesIO
from pathlib import Path
from typing import Tuple
import uuid

from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

from app.core.config import settings

ALLOWED_MIME_TYPES = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


async def validate_and_read_image(file: UploadFile) -> Tuple[bytes, str, str]:
    """Validate uploaded image MIME type, size, and integrity via Pillow."""
    content_type = (file.content_type or "").lower().strip()
    if content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Allowed types: JPEG, PNG, WEBP.",
        )

    raw_bytes = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if not raw_bytes or len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image file must be between 1 byte and {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    try:
        img = Image.open(BytesIO(raw_bytes))
        img.verify()
    except (UnidentifiedImageError, Exception):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is not a valid or intact image.",
        )

    ext = ALLOWED_MIME_TYPES[content_type]
    return raw_bytes, content_type, ext


def save_image_bytes(raw_bytes: bytes, ext: str, folder: str = "items") -> Tuple[str, str, str]:
    """Persist image bytes to configured storage provider and return (url, provider, storage_key)."""
    provider = settings.STORAGE_PROVIDER.lower().strip()
    filename = f"{uuid.uuid4()}{ext}"

    if provider == "cloudinary" and settings.CLOUDINARY_CLOUD_NAME:
        import cloudinary
        import cloudinary.uploader

        cloudinary.config(
            cloud_name=settings.CLOUDINARY_CLOUD_NAME,
            api_key=settings.CLOUDINARY_API_KEY,
            api_secret=settings.CLOUDINARY_API_SECRET,
            secure=True,
        )
        result = cloudinary.uploader.upload(
            BytesIO(raw_bytes),
            folder=f"findback/{folder}",
            public_id=filename.rsplit(".", 1)[0],
            resource_type="image",
        )
        return result["secure_url"], "cloudinary", result["public_id"]

    upload_root = Path(settings.LOCAL_UPLOAD_DIR) / folder
    upload_root.mkdir(parents=True, exist_ok=True)
    target_path = upload_root / filename
    target_path.write_bytes(raw_bytes)
    storage_key = f"{folder}/{filename}"
    return f"/uploads/{storage_key}", "local", storage_key
