"""
processor.py
============

This module provides functionality to process endpoints from configuration files
and generate schemas for them.
"""

from __future__ import annotations

import json
import os
from typing import Any, Dict, List

from .fetcher import fetch_json
from .schema import infer_schema


def process_endpoints(endpoints_file: str = 'config/finviz_endpoints.json', 
                     symbol: str = "AAPL") -> None:
    """Process endpoints from endpoints.json file and generate schemas.
    
    Args:
        endpoints_file (str): Path to the endpoints configuration file.
        symbol (str): Symbol to replace {symbol} placeholder in URLs.
    """
    # Create schemas directory if it doesn't exist
    schemas_dir = 'generated_schemas'
    os.makedirs(schemas_dir, exist_ok=True)
    
    try:
        with open(endpoints_file, 'r') as f:
            endpoints = json.load(f)
    except FileNotFoundError:
        print(f"Error: endpoints.json file not found at {endpoints_file}")
        return
    except json.JSONDecodeError as e:
        print(f"Error: Invalid JSON in endpoints.json: {e}")
        return
    
    '''
    example of endpoints.json:
    endpoints": [
            {
                "id": 1,
                "name": "price_history",
                "url": "https://api.example.com/quote/{symbol}/price-history",
                "description": "Historical price data",
                "options": {
                    "timeout": 5000
                }
            }
        ]
    '''
    # call for each endpoint and generate the schema
    for endpoint in endpoints["endpoints"]:
        url = endpoint["url"].replace('{symbol}', symbol)
        try:
            data = fetch_json(url)
            schema = infer_schema(data)
            print(json.dumps(schema, indent=2, ensure_ascii=False))
            
            # Save schema to the dedicated directory
            schema_filename = f'{endpoint["name"]}_schema.json'
            schema_path = os.path.join(schemas_dir, schema_filename)
            with open(schema_path, 'w') as f:
                json.dump(schema, f, indent=2, ensure_ascii=False)
            print(f'Schema for {endpoint["name"]} saved to {schema_path}')
        except Exception as e:
            print(f'Error processing {endpoint["name"]}: {e}')


def process_urls(urls: List[str]) -> None:
    """Fetch and infer schema for each provided URL, printing the results.

    Args:
        urls (List[str]): A list of URLs to process.
    """
    # Create schemas directory if it doesn't exist
    schemas_dir = 'generated_schemas'
    os.makedirs(schemas_dir, exist_ok=True)
    
    for i, url in enumerate(urls):
        print(f"Processing: {url}")
        try:
            data = fetch_json(url)
        except Exception as e:
            print(f"  Error: {e}")
            continue
        schema = infer_schema(data)
        
        # Add metadata to schema
        schema_with_metadata = {
            "url": url,
            "generated_at": json.dumps({"timestamp": "2024-01-01T00:00:00Z", "tool": "json_schema_generator"}),
            "schema": schema
        }
        
        print("  Inferred schema:")
        print(json.dumps(schema_with_metadata, indent=2, ensure_ascii=False))
        
        # Save schema to the dedicated directory
        schema_filename = f'url_{i+1}_schema.json'
        schema_path = os.path.join(schemas_dir, schema_filename)
        with open(schema_path, 'w') as f:
            json.dump(schema_with_metadata, f, indent=2, ensure_ascii=False)
        print(f"  Schema saved to: {schema_path}")
        print()
