"""Source adapters. Importing this package registers every adapter in base.REGISTRY."""
from . import aggregators, ats, boards, generic, platforms  # noqa: F401
from .base import REGISTRY, Http, RawJob, SourceError  # noqa: F401
