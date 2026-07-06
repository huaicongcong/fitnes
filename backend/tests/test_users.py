def test_root_and_health(client):
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["version"] == "1.0.0"

    health = client.get("/health")
    assert health.status_code == 200
    assert health.json() == {"status": "healthy"}


def test_get_user_creates_a_default_user_when_none_exists(client):
    resp = client.get("/users/")
    assert resp.status_code == 200
    body = resp.json()
    # defaults defined on the model
    assert body["weight"] == 75
    assert body["height"] == 176
    assert body["age"] == 28
    assert body["gender"] == "male"
    assert "id" in body


def test_create_user_then_update_reuses_the_same_row(client):
    created = client.post("/users/", json={"weight": 80, "height": 180})
    assert created.status_code == 200
    first_id = created.json()["id"]
    assert created.json()["weight"] == 80

    updated = client.post("/users/", json={"weight": 82})
    assert updated.status_code == 200
    assert updated.json()["id"] == first_id
    assert updated.json()["weight"] == 82
    # unchanged field is preserved
    assert updated.json()["height"] == 180


def test_only_one_user_row_is_ever_created(client, db_session):
    from backend.models import User

    client.post("/users/", json={"weight": 70})
    client.post("/users/", json={"weight": 71})
    client.get("/users/")

    assert db_session.query(User).count() == 1
