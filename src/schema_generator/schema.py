"""
schema.py
=========

This module provides functionality to automatically infer a simple schema
from arbitrary JSON payloads. The primary goal is to consume JSON responses
and produce a unified representation of their structure and data types.

The inferred schema is represented as a nested Python dictionary that
records the type of each field. For arrays, it tries to unify the
types of all items; if the items have heterogeneous types, it labels
them as "mixed". For objects, it lists each property and its type (or
its nested schema).
"""

from __future__ import annotations

from typing import Any, Dict, List, Union


def unify_types(types: List[Union[str, Dict[str, Any]]]) -> Union[str, Dict[str, Any]]:
    """Unify a list of type descriptors into a single type descriptor.

    If all types are equal, returns that type. If types differ, returns
    "mixed". If any type is a schema dict (from nested objects), and
    they are consistent, returns the unified schema.

    Args:
        types (List[Union[str, dict]]): A list of type descriptors.

    Returns:
        Union[str, dict]: A unified type descriptor or schema.
    """
    # If the list is empty, treat it as mixed (no information)
    if not types:
        return "mixed"

    # If all types are identical simple types
    first = types[0]
    if all(t == first for t in types):
        return first

    # If any item is a dict (schema), attempt to merge if consistent
    if all(isinstance(t, dict) for t in types):
        # Start merging the first schema
        merged = {}  # type: Dict[str, Any]
        keys = set().union(*(t.keys() for t in types))
        for key in keys:
            subtypes = [t.get(key) for t in types if key in t]
            merged[key] = unify_types(subtypes)  # recursive unify
        return merged

    # Otherwise, heterogenous types result in "mixed"
    return "mixed"


def infer_schema(data: Any) -> Union[str, Dict[str, Any]]:
    """Infer a simple schema from the given JSON-compatible data.

    The function analyzes the data type and recursively infers schemas for
    nested objects or arrays. The result is a type descriptor or a
    nested schema mapping.

    Args:
        data (Any): Any JSON-compatible Python object (dict, list, str, int, etc.).

    Returns:
        Union[str, dict]: A type descriptor or a schema mapping.
    """
    # Handle None explicitly
    if data is None:
        return "null"

    # Basic primitive types
    if isinstance(data, bool):
        return "boolean"
    if isinstance(data, (int, float)):
        # Distinguish between integers and floats if needed
        # If you want to differentiate, check if the number has decimals
        return "number"
    if isinstance(data, str):
        return "string"

    # If it's a list/array, infer type of each item and unify
    if isinstance(data, list):
        element_types = [infer_schema(item) for item in data]
        unified = unify_types(element_types)
        return {"type": "array", "items": unified}

    # If it's a dict/object, infer schema for each property
    if isinstance(data, dict):
        schema: Dict[str, Any] = {}
        for key, value in data.items():
            schema[key] = infer_schema(value)
        return schema

    # Fallback for unknown types
    return "unknown"
