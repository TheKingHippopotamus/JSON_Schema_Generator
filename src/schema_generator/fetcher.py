"""
fetcher.py
==========

This module provides functionality to fetch JSON data from URLs
while handling network errors and JSON parsing errors.
"""

from __future__ import annotations

import json
import requests
from typing import Any


def fetch_json(url: str) -> Any:
    """Fetch JSON data from the given URL.

    Args:
        url (str): The URL to fetch.

    Returns:
        Any: Parsed JSON data (Python objects).

    Raises:
        ValueError: If the response cannot be parsed as JSON.
        RuntimeError: If there is a network-related error.
    """
    try:
        # Create a request with proper headers to avoid 403 errors
        headers = {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'en-US,en;q=0.9',
            'Connection': 'keep-alive'
        }
        
        # Make the request with timeout
        response = requests.get(url, headers=headers, timeout=30)
        
        # Check if request was successful
        response.raise_for_status()
        
        # Check content type
        content_type = response.headers.get('Content-Type', '').lower()
        
        # Skip non-JSON content types
        if 'image/' in content_type or 'text/html' in content_type:
            raise ValueError(f"URL returns {content_type}, not JSON: {url}")
        
        # Try to parse as JSON (requests handles decompression automatically)
        try:
            return response.json()
        except json.JSONDecodeError as e:
            # If JSON parsing fails, get the text and show preview
            text_data = response.text
            text_data = text_data.strip()
            if not text_data:
                raise ValueError(f"Empty response from {url}")
            
            # Check if it starts with JSON-like characters
            if not text_data.startswith(('{', '[')):
                preview = text_data[:100] + ('...' if len(text_data) > 100 else '')
                raise ValueError(f"Response doesn't look like JSON. Preview: {preview}")
            
            # Try to parse again
            return json.loads(text_data)
    
    except requests.exceptions.RequestException as e:
        raise RuntimeError(f"Failed to fetch URL {url}: {e}")
    except json.JSONDecodeError as e:
        text_data = response.text[:100] if hasattr(response, 'text') else 'Unable to decode response'
        raise ValueError(f"Invalid JSON from {url}: {e}. Preview: {text_data}")
