def test_create_water_record(client):
    resp = client.post("/water-records/", json={"date": "2024-01-01", "hour": "10", "amount": 250})
    assert resp.status_code == 200
    assert resp.json()["amount"] == 250


def test_create_water_record_updates_existing_same_hour(client):
    client.post("/water-records/", json={"date": "2024-01-01", "hour": "10", "amount": 250})
    resp = client.post("/water-records/", json={"date": "2024-01-01", "hour": "10", "amount": 500})
    assert resp.json()["amount"] == 500

    by_date = client.get("/water-records/date/2024-01-01").json()
    assert by_date["total"] == 500
    assert len(by_date["records"]) == 1


def test_water_records_by_date_totals(client):
    client.post("/water-records/", json={"date": "2024-01-01", "hour": "10", "amount": 250})
    client.post("/water-records/", json={"date": "2024-01-01", "hour": "11", "amount": 300})

    resp = client.get("/water-records/date/2024-01-01")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 550
    assert len(body["records"]) == 2


def test_toggle_water_hour_adds_then_removes(client):
    added = client.post("/water-records/hour", json={"date": "2024-01-01", "hour": "9", "amount": 250})
    assert added.json()["added"] is True

    removed = client.post("/water-records/hour", json={"date": "2024-01-01", "hour": "9", "amount": 250})
    assert removed.json()["deleted"] is True

    assert client.get("/water-records/date/2024-01-01").json()["total"] == 0


def test_delete_water_record(client):
    created = client.post("/water-records/", json={"date": "2024-01-01", "hour": "10", "amount": 250})
    record_id = created.json()["id"]
    assert client.delete(f"/water-records/{record_id}").status_code == 200


def test_delete_missing_water_record_returns_404(client):
    assert client.delete("/water-records/9999").status_code == 404


def test_daily_summary_aggregates_all_sources(client):
    client.post("/food-records/", json={
        "date": "2024-01-01", "food_name": "鸡蛋", "calories": 100, "protein": 10,
        "carbs": 5, "fat": 2, "meal_type": "breakfast",
    })
    client.post("/food-records/", json={
        "date": "2024-01-01", "food_name": "牛奶", "calories": 50, "protein": 3,
        "carbs": 4, "fat": 3, "meal_type": "snack",
    })
    client.post("/water-records/", json={"date": "2024-01-01", "hour": "10", "amount": 250})
    client.post("/exercise-records/", json={
        "date": "2024-01-01", "exercise_name": "卧推", "sets": 4, "reps": "10",
        "weight": 60, "muscle_group": "胸", "completed": 1,
    })

    resp = client.get("/summary/date/2024-01-01")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_calories"] == 150
    assert body["total_protein"] == 13
    assert body["total_water"] == 250
    assert body["workout_completed"] == 1
    assert body["total_workout_exercises"] == 1


def test_range_summary_groups_by_date(client):
    client.post("/food-records/", json={
        "date": "2024-01-01", "food_name": "a", "calories": 100, "protein": 0,
        "carbs": 0, "fat": 0, "meal_type": "m",
    })
    client.post("/food-records/", json={
        "date": "2024-01-02", "food_name": "b", "calories": 200, "protein": 0,
        "carbs": 0, "fat": 0, "meal_type": "m",
    })
    client.post("/water-records/", json={"date": "2024-01-01", "hour": "10", "amount": 250})

    resp = client.get("/summary/range?start_date=2024-01-01&end_date=2024-01-02")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 2
    by_date = {d["date"]: d for d in data}
    assert by_date["2024-01-01"]["calories"] == 100
    assert by_date["2024-01-01"]["water"] == 250
    assert by_date["2024-01-02"]["calories"] == 200
