# Discount probe


def calc_discount(price, qty):
    """Discount docstring."""
    print("calc")
    if qty > 100:
        return price * 0.9
    return price
