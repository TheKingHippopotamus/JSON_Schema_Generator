"""
webapp.py
=========

Flask web application for Hippo Schema Generator.
Provides a modern web interface for schema generation.

Copyright (c) 2025 TheKingHippopotamus
Licensed under MIT License with Distribution Restriction.
See LICENSE file for full terms.

Usage: Personal, educational, and commercial use permitted.
Distribution: Requires explicit permission from copyright holder.
Contact: https://github.com/TheKingHippopotamus
"""

from flask import Flask, render_template, request, jsonify, send_file
import os
import sys
import json
import tempfile
import shutil
import re
import hashlib
from pathlib import Path
from urllib.parse import urlparse

# Add src directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from schema_generator.processor import process_endpoints, process_urls
from schema_generator.fetcher import fetch_json
from schema_generator.schema import infer_schema

app = Flask(__name__)

# Create temporary directory for web-generated schemas
TEMP_SCHEMAS_DIR = tempfile.mkdtemp(prefix='schema_generator_')
# Note: Temporary directory path not printed to avoid exposing system paths

# Schema indexing system
SCHEMA_INDEX = {}

def generate_schema_id(url: str, endpoint_name: str = None) -> str:
    """Generate a unique, readable ID for a schema based on URL and endpoint name."""
    parsed_url = urlparse(url)
    domain = parsed_url.netloc.replace('www.', '')
    
    # Extract meaningful parts from URL path
    path_parts = [part for part in parsed_url.path.split('/') if part and not part.isdigit()]
    
    # Create base name
    if endpoint_name:
        base_name = endpoint_name
    elif path_parts:
        base_name = path_parts[-1] if path_parts else 'api'
    else:
        base_name = 'api'
    
    # Clean up the name
    base_name = re.sub(r'[^a-zA-Z0-9_-]', '_', base_name.lower())
    base_name = re.sub(r'_+', '_', base_name).strip('_')
    
    # Add domain prefix for uniqueness
    domain_clean = re.sub(r'[^a-zA-Z0-9]', '', domain.split('.')[0])
    schema_id = f"{domain_clean}_{base_name}"
    
    # Ensure uniqueness
    counter = 1
    original_id = schema_id
    while schema_id in SCHEMA_INDEX:
        schema_id = f"{original_id}_{counter}"
        counter += 1
    
    return schema_id

def extract_url_info(url: str) -> dict:
    """Extract meaningful information from URL for indexing."""
    parsed_url = urlparse(url)
    domain = parsed_url.netloc.replace('www.', '')
    
    # Extract API version if present
    version_match = re.search(r'/v(\d+)/', parsed_url.path)
    version = version_match.group(1) if version_match else None
    
    # Extract resource type from path
    path_parts = [part for part in parsed_url.path.split('/') if part and not part.isdigit()]
    resource_type = path_parts[-1] if path_parts else 'api'
    
    # Extract query parameters
    query_params = parsed_url.query.split('&') if parsed_url.query else []
    
    return {
        'domain': domain,
        'version': version,
        'resource_type': resource_type,
        'path_parts': path_parts,
        'query_params': query_params,
        'full_path': parsed_url.path,
        'method': 'GET'  # Default, could be enhanced later
    }

def index_schema(schema_id: str, url: str, schema_data: dict, filename: str):
    """Add schema to the indexing system."""
    # Check if schema with this filename already exists to avoid duplicates
    for existing_id, existing_schema in SCHEMA_INDEX.items():
        if existing_schema['filename'] == filename:
            # Update existing schema instead of creating a duplicate
            print(f"Schema {filename} already indexed as {existing_id}, updating...")
            url_info = extract_url_info(url)
            SCHEMA_INDEX[existing_id].update({
                'url': url,
                'domain': url_info['domain'],
                'version': url_info['version'],
                'resource_type': url_info['resource_type'],
                'path_parts': url_info['path_parts'],
                'query_params': url_info['query_params'],
                'created_at': schema_data.get('generated_at'),
                'endpoint_name': schema_data.get('endpoint_name'),
                'symbol': schema_data.get('symbol'),
                'schema_size': len(json.dumps(schema_data.get('schema', {}))),
                'tags': generate_tags(url, schema_data)
            })
            return
    
    url_info = extract_url_info(url)
    
    SCHEMA_INDEX[schema_id] = {
        'id': schema_id,
        'url': url,
        'filename': filename,
        'domain': url_info['domain'],
        'version': url_info['version'],
        'resource_type': url_info['resource_type'],
        'path_parts': url_info['path_parts'],
        'query_params': url_info['query_params'],
        'created_at': schema_data.get('generated_at'),
        'endpoint_name': schema_data.get('endpoint_name'),
        'symbol': schema_data.get('symbol'),
        'schema_size': len(json.dumps(schema_data.get('schema', {}))),
        'tags': generate_tags(url, schema_data)
    }

def generate_tags(url: str, schema_data: dict) -> list:
    """Generate searchable tags for the schema."""
    tags = []
    parsed_url = urlparse(url)
    
    # Domain-based tags
    domain_parts = parsed_url.netloc.split('.')
    if len(domain_parts) > 1:
        tags.append(f"domain:{domain_parts[0]}")
    
    # Path-based tags
    path_parts = [part for part in parsed_url.path.split('/') if part and not part.isdigit()]
    for part in path_parts:
        if len(part) > 2:  # Skip very short parts
            tags.append(f"path:{part}")
    
    # Schema-based tags
    schema = schema_data.get('schema', {})
    if isinstance(schema, dict):
        for key in schema.keys():
            if isinstance(key, str) and len(key) > 2:
                tags.append(f"field:{key}")
    
    # Endpoint-specific tags
    if schema_data.get('endpoint_name'):
        tags.append(f"endpoint:{schema_data['endpoint_name']}")
    
    if schema_data.get('symbol'):
        tags.append(f"symbol:{schema_data['symbol']}")
    
    return list(set(tags))  # Remove duplicates

def search_schemas(query: str, filters: dict = None) -> list:
    """Search schemas by query and filters."""
    if not query and not filters:
        return list(SCHEMA_INDEX.values())
    
    results = []
    query_lower = query.lower() if query else ""
    
    for schema_id, schema_info in SCHEMA_INDEX.items():
        score = 0
        
        # Text search scoring
        if query:
            # Search in ID
            if query_lower in schema_id.lower():
                score += 10
            
            # Search in URL
            if query_lower in schema_info['url'].lower():
                score += 8
            
            # Search in domain
            if query_lower in schema_info['domain'].lower():
                score += 6
            
            # Search in resource type
            if query_lower in schema_info['resource_type'].lower():
                score += 4
            
            # Search in tags
            for tag in schema_info['tags']:
                if query_lower in tag.lower():
                    score += 2
            
            # Search in endpoint name
            if schema_info.get('endpoint_name') and query_lower in schema_info['endpoint_name'].lower():
                score += 5
        
        # Apply filters
        if filters:
            if filters.get('domain') and filters['domain'] not in schema_info['domain']:
                continue
            if filters.get('version') and filters['version'] != schema_info['version']:
                continue
            if filters.get('symbol') and filters['symbol'] != schema_info.get('symbol'):
                continue
            if filters.get('min_size') and schema_info['schema_size'] < filters['min_size']:
                continue
            if filters.get('max_size') and schema_info['schema_size'] > filters['max_size']:
                continue
        
        if score > 0 or not query:  # Include results with score > 0 or if no query
            results.append({
                **schema_info,
                'search_score': score
            })
    
    # Sort by search score (descending)
    results.sort(key=lambda x: x['search_score'], reverse=True)
    return results

@app.route('/')
def index():
    """Main page with the web interface."""
    return render_template('index.html')

def process_endpoints_for_web(endpoints_file: str, symbol: str):
    """Process endpoints and save schemas to temporary directory."""
    import json
    from schema_generator.fetcher import fetch_json
    from schema_generator.schema import infer_schema
    import datetime
    
    # Create temporary schemas directory
    os.makedirs(TEMP_SCHEMAS_DIR, exist_ok=True)
    
    try:
        with open(endpoints_file, 'r') as f:
            endpoints = json.load(f)
    except FileNotFoundError:
        raise ValueError(f"Endpoints file not found: {endpoints_file}")
    except json.JSONDecodeError as e:
        raise ValueError(f"Invalid JSON in endpoints file: {e}")
    
    schema_files = []
    for endpoint in endpoints["endpoints"]:
        url = endpoint["url"].replace('{symbol}', symbol)
        try:
            data = fetch_json(url)
            schema = infer_schema(data)
            
            # Add metadata to schema
            schema_with_metadata = {
                "url": url,
                "endpoint_name": endpoint["name"],
                "symbol": symbol,
                "generated_at": datetime.datetime.now().isoformat(),
                "tool": "json_schema_generator_web",
                "schema": schema
            }
            
            # Save schema to temporary directory
            schema_filename = f'{endpoint["name"]}_schema.json'
            schema_path = os.path.join(TEMP_SCHEMAS_DIR, schema_filename)
            with open(schema_path, 'w') as f:
                json.dump(schema_with_metadata, f, indent=2, ensure_ascii=False)
            
            # Generate schema ID and index it
            schema_id = generate_schema_id(url, endpoint["name"])
            index_schema(schema_id, url, schema_with_metadata, schema_filename)
            
            schema_files.append(schema_filename)
            
        except Exception as e:
            print(f'Error processing {endpoint["name"]}: {e}')
    
    return schema_files

@app.route('/api/generate_from_endpoints', methods=['POST'])
def generate_from_endpoints():
    """Generate schemas from endpoints configuration."""
    try:
        data = request.get_json()
        endpoints_file = data.get('endpoints_file', 'config/finviz_endpoints.json')
        symbol = data.get('symbol', 'AAPL')
        
        # Process endpoints using web-specific function
        schema_files = process_endpoints_for_web(endpoints_file, symbol)
        
        return jsonify({
            'success': True,
            'message': f'Successfully generated schemas for {symbol}',
            'schema_files': schema_files
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

def process_urls_for_web(urls: list):
    """Process URLs and save schemas to temporary directory."""
    from schema_generator.fetcher import fetch_json
    from schema_generator.schema import infer_schema
    import datetime
    
    # Create temporary schemas directory
    os.makedirs(TEMP_SCHEMAS_DIR, exist_ok=True)
    
    schema_files = []
    for i, url in enumerate(urls):
        try:
            data = fetch_json(url)
            schema = infer_schema(data)
            
            # Add metadata to schema
            schema_with_metadata = {
                "url": url,
                "generated_at": datetime.datetime.now().isoformat(),
                "tool": "json_schema_generator_web",
                "schema": schema
            }
            
            # Save schema to temporary directory
            schema_filename = f'url_{i+1}_schema.json'
            schema_path = os.path.join(TEMP_SCHEMAS_DIR, schema_filename)
            with open(schema_path, 'w') as f:
                json.dump(schema_with_metadata, f, indent=2, ensure_ascii=False)
            
            # Generate schema ID and index it
            schema_id = generate_schema_id(url)
            index_schema(schema_id, url, schema_with_metadata, schema_filename)
            
            schema_files.append(schema_filename)
            
        except Exception as e:
            print(f'Error processing URL {i+1}: {e}')
    
    return schema_files

@app.route('/api/generate_from_urls', methods=['POST'])
def generate_from_urls():
    """Generate schemas from provided URLs."""
    try:
        data = request.get_json()
        urls = data.get('urls', [])
        
        if not urls:
            return jsonify({
                'success': False,
                'error': 'No URLs provided'
            }), 400
        
        # Process URLs using web-specific function
        schema_files = process_urls_for_web(urls)
        
        return jsonify({
            'success': True,
            'message': f'Successfully generated schemas from {len(urls)} URLs',
            'schema_files': schema_files
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/schemas')
def list_schemas():
    """Get list of all generated schemas from temporary directory."""
    schemas = []
    
    if os.path.exists(TEMP_SCHEMAS_DIR):
        for file in os.listdir(TEMP_SCHEMAS_DIR):
            if file.endswith('.json'):
                file_path = os.path.join(TEMP_SCHEMAS_DIR, file)
                try:
                    with open(file_path, 'r', encoding='utf-8') as f:
                        schema_data = json.load(f)
                    schemas.append({
                        'filename': file,
                        'data': schema_data
                    })
                except Exception as e:
                    schemas.append({
                        'filename': file,
                        'error': str(e)
                    })
    
    return jsonify(schemas)

@app.route('/api/schemas/index')
def get_schema_index():
    """Get the complete schema index with search capabilities."""
    return jsonify({
        'total_schemas': len(SCHEMA_INDEX),
        'schemas': list(SCHEMA_INDEX.values())
    })

@app.route('/api/schemas/search')
def search_schemas_endpoint():
    """Search schemas with query and filters."""
    query = request.args.get('q', '')
    filters = {}
    
    # Parse filter parameters
    if request.args.get('domain'):
        filters['domain'] = request.args.get('domain')
    if request.args.get('version'):
        filters['version'] = request.args.get('version')
    if request.args.get('symbol'):
        filters['symbol'] = request.args.get('symbol')
    if request.args.get('min_size'):
        try:
            filters['min_size'] = int(request.args.get('min_size'))
        except ValueError:
            pass
    if request.args.get('max_size'):
        try:
            filters['max_size'] = int(request.args.get('max_size'))
        except ValueError:
            pass
    
    results = search_schemas(query, filters)
    
    return jsonify({
        'query': query,
        'filters': filters,
        'total_results': len(results),
        'results': results
    })

@app.route('/api/schema/by-id/<schema_id>')
def get_schema_by_id(schema_id):
    """Get schema by its indexed ID."""
    if schema_id not in SCHEMA_INDEX:
        return jsonify({'error': 'Schema ID not found'}), 404
    
    schema_info = SCHEMA_INDEX[schema_id]
    filename = schema_info['filename']
    
    try:
        file_path = os.path.join(TEMP_SCHEMAS_DIR, filename)
        if os.path.exists(file_path):
            with open(file_path, 'r', encoding='utf-8') as f:
                schema_data = json.load(f)
            return jsonify({
                'schema_data': schema_data,
                'index_info': schema_info
            })
        else:
            return jsonify({'error': 'Schema file not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/schema/<filename>')
def get_schema(filename):
    """Get specific schema file from temporary directory."""
    try:
        file_path = os.path.join(TEMP_SCHEMAS_DIR, filename)
        if os.path.exists(file_path):
            with open(file_path, 'r', encoding='utf-8') as f:
                schema_data = json.load(f)
            return jsonify(schema_data)
        else:
            return jsonify({'error': 'Schema file not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/schema/<filename>/edit', methods=['POST'])
def edit_schema(filename):
    """Edit a schema file."""
    try:
        file_path = os.path.join(TEMP_SCHEMAS_DIR, filename)
        if not os.path.exists(file_path):
            return jsonify({'error': 'Schema file not found'}), 404
        
        # Get the updated schema data
        updated_data = request.get_json()
        
        # Validate JSON structure
        if not isinstance(updated_data, dict):
            return jsonify({'error': 'Invalid schema format'}), 400
        
        # Save the updated schema
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(updated_data, f, indent=2, ensure_ascii=False)
        
        # Update the index if this schema is indexed
        for schema_id, schema_info in SCHEMA_INDEX.items():
            if schema_info['filename'] == filename:
                # Update schema size in index
                schema_info['schema_size'] = len(json.dumps(updated_data.get('schema', {})))
                break
        
        return jsonify({
            'success': True,
            'message': f'Schema {filename} updated successfully'
        })
        
    except json.JSONDecodeError as e:
        return jsonify({'error': f'Invalid JSON: {str(e)}'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/schema/<filename>/validate', methods=['POST'])
def validate_schema(filename):
    """Validate a schema structure."""
    try:
        file_path = os.path.join(TEMP_SCHEMAS_DIR, filename)
        if not os.path.exists(file_path):
            return jsonify({'error': 'Schema file not found'}), 404
        
        # Get the schema data to validate
        schema_data = request.get_json()
        
        # Basic validation
        validation_result = {
            'valid': True,
            'errors': [],
            'warnings': [],
            'stats': {}
        }
        
        # Check if schema has required fields
        if 'schema' not in schema_data:
            validation_result['errors'].append('Missing required field: schema')
            validation_result['valid'] = False
        
        if 'url' not in schema_data:
            validation_result['warnings'].append('Missing field: url')
        
        # Analyze schema structure
        if 'schema' in schema_data:
            schema = schema_data['schema']
            validation_result['stats'] = analyze_schema_structure(schema)
        
        return jsonify(validation_result)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def analyze_schema_structure(schema):
    """Analyze schema structure and return statistics."""
    stats = {
        'total_fields': 0,
        'nested_objects': 0,
        'arrays': 0,
        'primitive_types': 0,
        'max_depth': 0,
        'field_types': {}
    }
    
    def analyze_recursive(obj, depth=0):
        stats['max_depth'] = max(stats['max_depth'], depth)
        
        if isinstance(obj, dict):
            stats['total_fields'] += len(obj)
            for key, value in obj.items():
                if isinstance(value, dict):
                    if 'type' in value and value['type'] == 'array':
                        stats['arrays'] += 1
                    else:
                        stats['nested_objects'] += 1
                    analyze_recursive(value, depth + 1)
                elif isinstance(value, str):
                    stats['primitive_types'] += 1
                    stats['field_types'][value] = stats['field_types'].get(value, 0) + 1
                else:
                    stats['primitive_types'] += 1
    
    analyze_recursive(schema)
    return stats

@app.route('/api/download/<filename>')
def download_schema(filename):
    """Download schema file from temporary directory."""
    try:
        file_path = os.path.join(TEMP_SCHEMAS_DIR, filename)
        if os.path.exists(file_path):
            return send_file(file_path, as_attachment=True)
        else:
            return jsonify({'error': 'Schema file not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Create templates directory if it doesn't exist
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static', exist_ok=True)
    
    # Get debug mode from environment variable (default: False for production)
    debug_mode = os.getenv('FLASK_DEBUG', 'False').lower() in ('true', '1', 'yes')
    
    print("🚀 Starting JSON Schema Generator Web App...")
    print("📱 Open your browser and go to: http://localhost:3333")
    print("🛑 Press Ctrl+C to stop the server")
    if debug_mode:
        print("⚠️  Running in DEBUG mode (set FLASK_DEBUG=false for production)")
    print("🗑️  Temporary files will be cleaned up when server stops")
    
    try:
        app.run(debug=debug_mode, host='0.0.0.0', port=3333)
    finally:
        # Clean up temporary directory when server stops
        if os.path.exists(TEMP_SCHEMAS_DIR):
            shutil.rmtree(TEMP_SCHEMAS_DIR)
            print("🗑️  Cleaned up temporary directory")
