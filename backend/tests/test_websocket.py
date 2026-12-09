def test_websocket_stop(client):
    with client.websocket_connect('/ws/transcribe') as socket:
        connected = socket.receive_json()
        assert connected['type'] == 'status'
        socket.send_json({'action': 'stop'})
        final = socket.receive_json()
        assert final['type'] == 'final'
        assert final['text'] == ''
