def test_health(client):
    response = client.get('/health')
    assert response.status_code == 200
    assert response.json()['database'] in {'healthy', 'unhealthy'}


def test_create_get_update_delete(client):
    created = client.post('/api/transcriptions', json={
        'title': 'Team meeting', 'transcript_text': 'Namaste, welcome',
        'detected_language': 'hi', 'duration_seconds': 12.5,
    })
    assert created.status_code == 201
    item = created.json()
    assert item['id'] > 0

    fetched = client.get(f'/api/transcriptions/{item["id"]}')
    assert fetched.status_code == 200
    assert fetched.json()['title'] == 'Team meeting'

    updated = client.put(f'/api/transcriptions/{item["id"]}', json={'title': 'Updated meeting'})
    assert updated.status_code == 200
    assert updated.json()['title'] == 'Updated meeting'

    deleted = client.delete(f'/api/transcriptions/{item["id"]}')
    assert deleted.status_code == 204
    assert client.get(f'/api/transcriptions/{item["id"]}').status_code == 404


def test_invalid_id_and_empty_text(client):
    assert client.get('/api/transcriptions/99999').status_code == 404
    invalid = client.post('/api/transcriptions', json={'title': ' ', 'transcript_text': ' '})
    assert invalid.status_code == 422


def test_pagination_search_and_stats(client):
    for index in range(3):
        client.post('/api/transcriptions', json={'title': f'Recording {index}', 'transcript_text': f'Text {index}', 'detected_language': 'en'})
    result = client.get('/api/transcriptions', params={'page': 1, 'page_size': 2, 'search': 'Recording'})
    assert result.status_code == 200
    assert result.json()['total'] == 3
    assert len(result.json()['items']) == 2
    stats = client.get('/api/stats')
    assert stats.status_code == 200
    assert stats.json()['total_transcriptions'] == 3

def test_list_transcriptions_filters_by_language(client):
    client.post("/api/transcriptions", json={
        "title": "English recording",
        "transcript_text": "Hello world",
        "detected_language": "en",
    })
    client.post("/api/transcriptions", json={
        "title": "Hindi recording",
        "transcript_text": "Namaste",
        "detected_language": "hi",
    })

    response = client.get(
        "/api/transcriptions",
        params={"language": "en"},
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["title"] == "English recording"


def test_list_transcriptions_sort_oldest(client):
    for title in ["First", "Second"]:
        response = client.post("/api/transcriptions", json={
            "title": title,
            "transcript_text": "Test transcript",
            "detected_language": "en",
        })
        assert response.status_code == 201

    response = client.get(
        "/api/transcriptions",
        params={"sort": "oldest"},
    )

    assert response.status_code == 200
    titles = [item["title"] for item in response.json()["items"]]
    assert titles == ["First", "Second"]


def test_list_transcriptions_invalid_pagination(client):
    assert client.get(
        "/api/transcriptions",
        params={"page": 0},
    ).status_code == 422

    assert client.get(
        "/api/transcriptions",
        params={"page_size": 101},
    ).status_code == 422


def test_list_transcriptions_invalid_sort(client):
    response = client.get(
        "/api/transcriptions",
        params={"sort": "random"},
    )

    assert response.status_code == 422


def test_stats_empty_database(client):
    response = client.get("/api/stats")

    assert response.status_code == 200
    assert response.json()["total_transcriptions"] == 0
    assert response.json()["total_duration_seconds"] == 0.0
    assert response.json()["language_distribution"] == {}


def test_stats_language_distribution(client):
    client.post("/api/transcriptions", json={
        "title": "English",
        "transcript_text": "Hello",
        "detected_language": "en",
        "duration_seconds": 10,
    })
    client.post("/api/transcriptions", json={
        "title": "Hindi",
        "transcript_text": "Namaste",
        "detected_language": "hi",
        "duration_seconds": 20,
    })

    response = client.get("/api/stats")

    assert response.status_code == 200
    data = response.json()
    assert data["total_transcriptions"] == 2
    assert data["total_duration_seconds"] == 30.0
    assert data["language_distribution"] == {"en": 1, "hi": 1}
