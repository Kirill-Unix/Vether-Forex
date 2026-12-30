# Discount calculation probe


def calc_discount(price, qty):
    """Calculate the discounted price for bulk orders."""
    print("calc_discount start")
    if qty > 100:
        return price * 0.9
    return price


def apply_discount(price, qty):
    try:
        return calc_discount(price, qty)
    except Exception:
        pass
