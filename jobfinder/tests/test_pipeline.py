from app import pipeline
from app.sources import RawJob, SourceError


class _Ctx:
    http = None

    def __init__(self):
        self.throttled = {}


class _Adapter:
    calls = 0

    def detail(self, raw, http):
        _Adapter.calls += 1
        raise SourceError("HTTP 429 from https://example.org/job/1")


def test_detail_backs_off_after_repeated_429():
    ctx, ad = _Ctx(), _Adapter()
    for i in range(10):
        raw = RawJob(source_key="emp-example", external_id=str(i), title="Coordinator", url=f"https://example.org/job/{i}")
        pipeline._detail(ctx, raw, ad)
    assert _Adapter.calls == pipeline.THROTTLE_LIMIT
