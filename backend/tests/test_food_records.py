def _food_payload(**overrides):
    payload = {
        "date": "2024-01-01",
        "food_name": "鸡蛋",
        "calories": 144,
        "protein": 13,
        "carbs": 1,
        "fat": 10,
        "meal_type": "breakfast",
    }
    payload.update(overrides)
    return payload


def test_create_food_record_assigns_default_user(client):
    resp = client.post("/food-records/", json=_food_payload())
    assert resp.status_code == 200
    body = resp.json()
    assert body["user_id"] == 1
    assert body["food_name"] == "鸡蛋"
    assert "id" in body


def test_get_food_records_by_date(client):
    client.post("/food-records/", json=_food_payload(date="2024-01-01"))
    client.post("/food-records/", json=_food_payload(date="2024-01-02", food_name="牛奶"))

    resp = client.get("/food-records/date/2024-01-01")
    assert resp.status_code == 200
    records = resp.json()
    assert len(records) == 1
    assert records[0]["food_name"] == "鸡蛋"


def test_get_food_records_filters_by_range(client):
    client.post("/food-records/", json=_food_payload(date="2024-01-01"))
    client.post("/food-records/", json=_food_payload(date="2024-01-05"))
    client.post("/food-records/", json=_food_payload(date="2024-01-10"))

    resp = client.get("/food-records/?start_date=2024-01-02&end_date=2024-01-06")
    assert resp.status_code == 200
    assert len(resp.json()) == 1


def test_get_food_records_without_filters_returns_all(client):
    client.post("/food-records/", json=_food_payload(date="2024-01-01"))
    client.post("/food-records/", json=_food_payload(date="2024-01-02"))

    resp = client.get("/food-records/")
    assert resp.status_code == 200
    assert len(resp.json()) == 2


def test_delete_food_record(client):
    created = client.post("/food-records/", json=_food_payload())
    record_id = created.json()["id"]

    deleted = client.delete(f"/food-records/{record_id}")
    assert deleted.status_code == 200
    assert deleted.json() == {"message": "删除成功"}

    assert client.get("/food-records/date/2024-01-01").json() == []


def test_delete_missing_food_record_returns_404(client):
    resp = client.delete("/food-records/9999")
    assert resp.status_code == 404
    assert resp.json()["detail"] == "记录不存在"
