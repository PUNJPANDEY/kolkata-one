"""
KOLKATA ONE v1.2.0 — Authoritative Shared-Auto Routing Package.
"""
from .engine import SharedAutoRoutingEngine
from .graph_loader import AutoRoutingGraph, build_auto_routing_graph
from .models import AutoRoutingResult, CoverageDiagnosticItem, NormalizedPoint
from .normalization import (
    InputValidationError,
    KOLKATA_BOUNDS,
    is_point_within_kolkata_bounds,
    normalize_allowed_modes,
    normalize_point,
    normalize_preference,
    validate_origin_destination,
)

__all__ = [
    "SharedAutoRoutingEngine",
    "AutoRoutingGraph",
    "AutoRoutingResult",
    "CoverageDiagnosticItem",
    "NormalizedPoint",
    "InputValidationError",
    "KOLKATA_BOUNDS",
    "build_auto_routing_graph",
    "is_point_within_kolkata_bounds",
    "normalize_allowed_modes",
    "normalize_point",
    "normalize_preference",
    "validate_origin_destination",
]
