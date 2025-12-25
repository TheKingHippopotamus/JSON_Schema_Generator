"""
JSON Schema Generator Package
============================

This package provides functionality to automatically infer schemas
from JSON data fetched from URLs or configuration files.
"""

from .fetcher import fetch_json
from .schema import infer_schema, unify_types
from .processor import process_endpoints, process_urls

__version__ = "1.0.0"
__all__ = ["fetch_json", "infer_schema", "unify_types", "process_endpoints", "process_urls"]
