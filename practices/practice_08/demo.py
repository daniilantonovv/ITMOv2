"""Populate a separate local demo database. Never touch the operator database."""
from pathlib import Path
from app.models import CollectionIn
from app.storage import CollectionStore, DuplicateCartUrlError

def seed(path):
    store = CollectionStore(path)
    for i, (title, category, products) in enumerate([
        ("Завтрак за 10 минут", "Завтрак", [("Овсяные хлопья", 132, 340), ("Молоко", 94, 210)]),
        ("Ужин на двоих", "Ужин", [("Форель", 639, 560), ("Спаржа", 274, 65)]),
        ("Салат с авокадо", "Обед", [("Авокадо", 149, 230), ("Томаты", 189, 70), ("Руккола", 105, 18)]),
        ("Ужин по-итальянски", "Ужин", [("Пенне", 139, 700), ("Песто", 249, 420), ("Пармезан", 299, 320)]),
        ("Пикник в парке", "Перекус", [("Багет", 89, 520), ("Бри", 319, 360), ("Виноград", 249, 220)]),
        ("Завтрак с ягодами", "Завтрак", [("Йогурт", 109, 125), ("Малина", 259, 65), ("Гранола", 215, 310)]),
    ]):
        try:
            store.create(CollectionIn(title=title, category=category, cart_url=f"https://vkusvill.ru/#demo-{i}",
                products=[dict(name=n, price=p, kcal=k) for n,p,k in products]))
        except DuplicateCartUrlError:
            pass

if __name__ == "__main__":
    seed(Path("data/demo.db"))
