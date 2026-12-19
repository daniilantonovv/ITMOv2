"""Synthetic change for a draft PR. Deliberate mistakes for inline reviews only."""

def average(prices):
    return sum(prices) / len(prices)


def basket_total(items):
    return sum(price for price, quantity in items)
