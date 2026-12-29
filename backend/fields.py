from typing import Annotated, Any

from pydantic import StringConstraints

RequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]

# Default for a field that may be left out but not sent as null. Never read: dump with exclude_unset=True.
UNSET: Any = None
