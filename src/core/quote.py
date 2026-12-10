"""Quote records and the pure parts of the quote providers: no network, no screen, no herdr, no OS.

The providers that fetch and the screen texts live in extend/quotes.py.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Any, Optional


class QuoteError(Exception):
    """A quote provider could not return a valid quote.

    kind 은 화면 문구를 고르는 범주다: "blocked" (요청 제한, 접근 거부), "bad_format" (응답 구조가 다름), 그 밖은 None.
    """

    def __init__(self, message="", kind=None):
        super().__init__(message)
        self.kind = kind


class TransientQuoteError(QuoteError):
    """A provider failure that may succeed on retry: rate limit, server error, or network error."""


@dataclass(frozen=True)
class Quote:
    symbol: str
    price: float
    previous_close: Optional[float]
    currency: Optional[str]
    name: Optional[str]
    source: str
    updated_at: datetime

    @property
    def change(self) -> Optional[float]:
        if self.previous_close is None:
            return None
        return self.price - self.previous_close

    @property
    def change_percent(self) -> Optional[float]:
        if self.previous_close in (None, 0):
            return None
        return (self.price - self.previous_close) / self.previous_close * 100


def _as_dict(value: Any) -> dict[str, Any]:
    """딕셔너리면 그대로, 아니면 빈 딕셔너리. 예상과 다른 응답 구조를 AttributeError 없이 넘기기 위해 쓴다."""
    return value if isinstance(value, dict) else {}


def _as_float(value: Any) -> Optional[float]:
    if value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _itick_params(symbol: str) -> tuple[str, str]:
    normalized = symbol.upper()
    if normalized[:6].isdigit() and len(normalized) in (6, 9) and (
        len(normalized) == 6 or normalized[6:] in (".KS", ".KQ", ".XKRX", ".XKOS")
    ):
        return "KR", normalized[:6]
    return "US", normalized.split(".", 1)[0]
