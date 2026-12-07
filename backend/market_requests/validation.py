from merchants.validation import CATEGORIES, text

UNITS = ("piece", "carton", "box", "kg", "bag", "litre", "meter", "lot")


def request_data(data):
    category = data.get("category")
    if not isinstance(category, str) or category not in CATEGORIES:
        raise ValueError("Sélectionne une catégorie valide.")
    unit = data.get("unit", "piece")
    if not isinstance(unit, str) or unit not in UNITS:
        raise ValueError("Sélectionne une unité valide.")
    quantity = data.get("quantity", 1)
    if type(quantity) is not int or not 1 <= quantity <= 1000000:
        raise ValueError("Quantité comprise entre 1 et 1 000 000.")
    return {
        "title": text(data.get("title", ""), 160, True),
        "description": text(data.get("description", ""), 600),
        "category": category,
        "quantity": quantity,
        "unit": unit,
        "city": text(data.get("city", ""), 80, True),
        "district": text(data.get("district", ""), 80),
    }
