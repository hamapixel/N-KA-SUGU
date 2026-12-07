from io import BytesIO
from PIL import Image, ImageOps, UnidentifiedImageError

CATEGORIES = frozenset(("phones", "motos", "auto", "tools", "building", "food", "electric", "appliances", "clothes"))
DOCUMENT_TYPES = ("rccm", "nif", "other")
MAX_FILE = 2 * 1024 * 1024


def text(value, length, required=False):
    if not isinstance(value, str):
        raise ValueError("Champ invalide.")
    value = " ".join(value.split())
    if len(value) > length or (required and not value):
        raise ValueError("Vérifie les champs obligatoires et leur longueur.")
    return value


def shop_data(data):
    categories = data.get("categories")
    if not isinstance(categories, list) or not categories or len(categories) > len(CATEGORIES) or not all(isinstance(c, str) and c in CATEGORIES for c in categories):
        raise ValueError("Sélectionne au moins une catégorie valide.")
    if len(set(categories)) != len(categories):
        raise ValueError("Catégories en double.")
    document_type = data.get("document_type", "")
    if document_type not in ("", *DOCUMENT_TYPES):
        raise ValueError("Type de document invalide.")
    return {
        "name": text(data.get("name", ""), 100, True),
        "city": text(data.get("city", ""), 80, True),
        "district": text(data.get("district", ""), 80, True),
        "address": text(data.get("address", ""), 200),
        "hours": text(data.get("hours", ""), 160),
        "categories": categories,
        "document_type": document_type,
    }


def validated_asset(kind, uploaded):
    if uploaded is None or uploaded.size <= 0 or uploaded.size > MAX_FILE:
        raise ValueError("Fichier requis, 2 Mo maximum.")
    raw = uploaded.read(MAX_FILE + 1)
    if len(raw) > MAX_FILE:
        raise ValueError("Fichier trop volumineux.")
    if kind == "document":
        if not raw.startswith(b"%PDF-") or b"%%EOF" not in raw[-2048:]:
            raise ValueError("Document PDF requis.")
        return raw, "application/pdf"
    if kind not in ("logo", "photo"):
        raise ValueError("Type de fichier invalide.")
    try:
        with Image.open(BytesIO(raw)) as image:
            if image.format not in ("JPEG", "PNG") or image.width * image.height > 12_000_000:
                raise ValueError("Image JPEG ou PNG, 12 mégapixels maximum.")
            image = ImageOps.exif_transpose(image)
            image.thumbnail((1000, 1000))
            image = image.convert("RGB")
            output = BytesIO()
            image.save(output, format="JPEG", quality=82, optimize=True)
            return output.getvalue(), "image/jpeg"
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise ValueError("Image invalide.") from exc
