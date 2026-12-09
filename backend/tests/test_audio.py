from app.utils.audio import merge_transcript


def test_merge_no_overlap():
    assert merge_transcript('hello world', 'this is a test') == 'hello world this is a test'


def test_merge_overlap():
    assert merge_transcript('hello world today', 'today is sunny') == 'hello world today is sunny'


def test_merge_empty():
    assert merge_transcript('', 'Namaste') == 'Namaste'
