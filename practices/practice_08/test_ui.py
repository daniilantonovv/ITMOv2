import os
import socket
import threading
import time
from pathlib import Path

import pytest
import uvicorn
from playwright.sync_api import expect, sync_playwright

from app.main import create_app
from demo import seed


@pytest.fixture(scope="module")
def server(tmp_path_factory):
    db = tmp_path_factory.mktemp("db") / "test.db"
    seed(db)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        api = uvicorn.Server(uvicorn.Config(create_app(db), log_level="error"))
        thread = threading.Thread(target=api.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(100):
                if api.started:
                    break
                time.sleep(.05)
            assert api.started
            yield f"http://127.0.0.1:{sock.getsockname()[1]}"
        finally:
            api.should_exit = True
            thread.join(3)


@pytest.fixture(scope="module")
def browser(server):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL"))
        yield browser
        browser.close()


@pytest.fixture
def page(browser, server):
    page = browser.new_page(viewport={"width": 1200, "height": 900})
    page.goto(server)
    expect(page.locator("article")).to_have_count(6)
    yield page
    page.close()


def capture(page, name):
    if os.getenv("CAPTURE"):
        page.screenshot(path=Path("evidence") / (name + ".png"), full_page=True)


def test_real_search(page):
    capture(page, "initial")
    page.keyboard.press("Tab")
    field = page.get_by_label("Название подборки")
    expect(field).to_be_focused()
    field.fill(" УЖИН ")
    capture(page, "input")
    field.press("Enter")
    expect(page.locator("h3")).to_have_text(["Ужин по-итальянски", "Ужин на двоих"])
    expect(page.get_by_text("687 ₽")).to_be_visible()
    capture(page, "success")
    page.set_viewport_size({"width": 360, "height": 920})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, "mobile")
    page.get_by_text("Все подборки").click()
    expect(page.locator("article")).to_have_count(6)


def test_validation(page):
    for text, reason in [("  ", "Введите название"), ("я"*121, "Максимум 120")]:
        page.locator("input").fill(text)
        page.get_by_text("Найти").click()
        expect(page.get_by_role("alert")).to_contain_text(reason)
        expect(page.locator("input")).to_be_focused()


def test_pending_and_empty(page):
    pending = []
    page.route("**/api/collections?*", lambda route: pending.append(route))
    page.locator("input").fill("суп")
    button = page.get_by_text("Найти")
    button.dblclick()
    page.keyboard.press("Enter")
    expect(button).to_be_disabled()
    expect(page.get_by_role("status")).to_contain_text("Ищем")
    capture(page, "loading")
    page.wait_for_timeout(150)
    assert len(pending) == 1
    pending[0].fulfill(json=[])
    expect(page.get_by_role("status")).to_contain_text("Нет совпадений")
    expect(page.locator("article")).to_have_count(0)
    capture(page, "empty")


def test_retry(page):
    data = page.request.get(page.url + "api/collections?q=пикник").json()
    replies = [(503, {"detail": "storage unavailable"}), (200, data)]
    def respond(route):
        status, body = replies.pop(0)
        route.fulfill(status=status, json=body)
    page.route("**/api/collections?*", respond)
    page.locator("input").fill("пикник")
    page.get_by_text("Найти").click()
    expect(page.get_by_role("status")).to_contain_text("Не удалось")
    capture(page, "error")
    page.get_by_text("Повторить").click()
    expect(page.locator("h3")).to_have_text("Пикник в парке")


def test_empty_catalog(page):
    page.route("**/api/collections?*", lambda route: route.fulfill(json=[]))
    page.reload()
    expect(page.get_by_role("status")).to_have_text("Подборок пока нет.")
