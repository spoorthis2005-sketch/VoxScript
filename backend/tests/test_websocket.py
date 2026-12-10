
from types import SimpleNamespace

from app.services.speech_service import speech_service


class FakeGeminiSession:
    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False

    async def receive(self):
        if False:
            yield None

    async def send_realtime_input(self, **kwargs):
        pass


def test_websocket_stop(client, monkeypatch):
    fake_session = FakeGeminiSession()

    fake_client = SimpleNamespace(
        aio=SimpleNamespace(
            live=SimpleNamespace(
                connect=lambda **kwargs: fake_session
            )
        )
    )

    monkeypatch.setattr(
        speech_service,
        "get_client",
        lambda: fake_client,
    )

    with client.websocket_connect("/ws/transcribe") as socket:
        connected = socket.receive_json()

        assert connected["type"] == "status"
        assert connected["status"] == "connected"

        socket.send_json({"action": "stop"})

        final = socket.receive_json()

        assert final["type"] == "final"
        assert final["text"] == ""
