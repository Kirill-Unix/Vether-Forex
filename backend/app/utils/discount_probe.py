BULK_ORDER_QUANTITY_THRESHOLD = 100
BULK_ORDER_DISCOUNT_RATE = 0.9


def calculate_discount(price: float, quantity: int) -> float:
    if quantity > BULK_ORDER_QUANTITY_THRESHOLD:
        return price * BULK_ORDER_DISCOUNT_RATE
    return price
