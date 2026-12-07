import re


def normalize_phone(value):
    if not isinstance(value, str) or len(value) > 32:
        raise ValueError("Numéro invalide.")
    value = re.sub(r"[ .-]", "", value)
    if value.startswith("+223"):
        value = value[4:]
    elif value.startswith("00223"):
        value = value[5:]
    if not re.fullmatch(r"[0-9]{8}", value):
        raise ValueError("Saisis un numéro malien de 8 chiffres.")
    return "+223" + value


def clean_name(value):
    if not isinstance(value, str):
        raise ValueError("Nom invalide.")
    value = " ".join(value.split())
    if not 2 <= len(value) <= 100 or any(ord(c) < 32 for c in value):
        raise ValueError("Saisis un nom de 2 à 100 caractères.")
    return value
