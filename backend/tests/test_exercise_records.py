def _exercise_payload(**overrides):
    payload = {
        "date": "2024-01-01",
        "exercise_name": "卧推",
        "sets": 4,
        "reps": "10",
        "weight": 60,
        "muscle_group": "胸",
        "completed": 0,
    }
    payload.update(overrides)
    return payload


def test_create_and_get_exercise_by_date(client):
    client.post("/exercise-records/", json=_exercise_payload())
    resp = client.get("/exercise-records/date/2024-01-01")
    assert resp.status_code == 200
    assert len(resp.json()) == 1
    assert resp.json()[0]["exercise_name"] == "卧推"


def test_get_exercise_records_range_filter(client):
    client.post("/exercise-records/", json=_exercise_payload(date="2024-01-01"))
    client.post("/exercise-records/", json=_exercise_payload(date="2024-01-09"))
    resp = client.get("/exercise-records/?start_date=2024-01-05&end_date=2024-01-10")
    assert len(resp.json()) == 1


def test_completed_endpoint_returns_only_completed_names(client):
    client.post("/exercise-records/", json=_exercise_payload(exercise_name="卧推", completed=1))
    client.post("/exercise-records/", json=_exercise_payload(exercise_name="深蹲", completed=0))

    resp = client.get("/exercise-records/completed/2024-01-01")
    assert resp.status_code == 200
    assert resp.json() == ["卧推"]


def test_toggle_exercise_completed_flips_flag(client):
    client.post("/exercise-records/", json=_exercise_payload(exercise_name="硬拉", completed=0))

    first = client.post("/exercise-records/toggle/2024-01-01/硬拉")
    assert first.status_code == 200
    assert first.json()["completed"] == 1

    second = client.post("/exercise-records/toggle/2024-01-01/硬拉")
    assert second.json()["completed"] == 0


def test_mark_exercise_completed(client):
    created = client.post("/exercise-records/", json=_exercise_payload(completed=0))
    record_id = created.json()["id"]

    resp = client.patch(f"/exercise-records/{record_id}/complete")
    assert resp.status_code == 200

    records = client.get("/exercise-records/date/2024-01-01").json()
    assert records[0]["completed"] == 1


def test_mark_missing_exercise_completed_returns_404(client):
    resp = client.patch("/exercise-records/9999/complete")
    assert resp.status_code == 404


def test_delete_exercise_record(client):
    created = client.post("/exercise-records/", json=_exercise_payload())
    record_id = created.json()["id"]
    assert client.delete(f"/exercise-records/{record_id}").status_code == 200
    assert client.get("/exercise-records/date/2024-01-01").json() == []


def test_delete_missing_exercise_returns_404(client):
    assert client.delete("/exercise-records/9999").status_code == 404


def test_save_daily_workout_replaces_existing_records(client):
    client.post("/exercise-records/", json=_exercise_payload(exercise_name="旧动作"))

    payload = {
        "date": "2024-01-01",
        "exercises": [
            {"exercise_name": "卧推", "sets": 4, "reps": "10", "weight": 60, "muscle_group": "胸", "completed": 0},
            {"exercise_name": "深蹲", "sets": 5, "reps": "5", "weight": 100, "muscle_group": "腿", "completed": 1},
        ],
    }
    resp = client.post("/exercise-records/daily", json=payload)
    assert resp.status_code == 200
    assert resp.json()["count"] == 2

    records = client.get("/exercise-records/date/2024-01-01").json()
    names = sorted(r["exercise_name"] for r in records)
    assert names == ["卧推", "深蹲"]
    assert "旧动作" not in names
