# Hippo Schema Generator

A professional web application that automatically generates JSON schemas from API endpoints and URLs. Transform unstructured API responses into structured, validated schemas for development, testing, and documentation purposes.

[![GitHub](https://img.shields.io/badge/GitHub-TheKingHippopotamus-blue?style=for-the-badge&logo=github)](https://github.com/TheKingHippopotamus)

## Overview

Hippo Schema Generator turns any JSON API response into a clean, validated schema in seconds. It’s built to shorten handoffs between backend, QA, and frontend teams by producing consistent contracts and ready-to-use artifacts.

**Built from a real need:** while wiring multiple third-party APIs, response shapes kept drifting and reviews stalled. I wanted a fast, local way to infer schemas, validate responses, and hand teammates ready-to-use contracts without waiting on backend updates. This tool became the repeatable path: drop a URL or config, get a schema, visualize, validate, and ship.

### Why it matters
- Cuts onboarding time: generate schemas instantly instead of hand-writing them.
- Reduces defects: consistent validation targets for QA and contract tests.
- Speeds delivery: auto-generated schemas power mock data, type-safe clients, and forms.

## Highlights
- **Dual interface**: modern web UI + CLI for automation.
- **Instant inference**: nested objects/arrays unified into precise schemas.
- **Configurable sources**: process endpoint configs or ad-hoc URLs.
- **Schema management**: list, preview, download, edit, validate.
- **Searchable index**: tag-based search across generated schemas.
- **Built-in validation tools**: stats, structure checks, and JSON editing in-browser.
- **Responsive UI**: Bootstrap-based layout that works on desktop and mobile.

### Review this project in 5 minutes
- Launch the web app, generate a schema from a sample URL, and download it.
- Open the Schema Editor, tweak JSON inline, and validate it.
- Search schemas by tags/domain to see the index in action.
- Flip `FLASK_DEBUG` to see the production-safe defaults.

## Demo in 2 minutes (Web)
1. `./start_webapp.sh`
2. Browse to `http://localhost:3333`
3. Choose **From Endpoints** or **From URLs**
4. Click **Generate Schemas** and view/download results

## Quick Start (CLI)
```bash
python3 main.py
```
Options:
1) Generate schemas from `config/endpoints.json`
2) Generate schemas from custom URLs

## Project Structure

```
├── webapp.py                  # Flask web application
├── main.py                    # Command line interface
├── start_webapp.sh            # Setup and launch script
├── requirements.txt           # Python dependencies
├── templates/                 # Web templates
├── static/                    # UI assets (CSS/JS/logo)
├── config/                    # Endpoint configurations (examples only)
├── src/schema_generator/      # Core schema generation logic
└── generated_schemas/         # Output directory for generated schemas
```

## Technical Specifications

### Backend
- **Framework**: Flask 2.3.3+
- **Language**: Python 3.9+
- **Key deps**: Werkzeug, Flask-Cors, Requests

### Frontend
- **CSS Framework**: Bootstrap 5.3
- **Icons**: Font Awesome 6.4
- **Typography**: Inter font family
- **JavaScript**: ES6+ with async/await

### Schema Generation
- Handles nested objects and arrays
- Unifies types across array elements
- Infers data types from samples
- Produces property descriptions and schema statistics

## API Endpoints

### Web Interface Endpoints
- `GET /` - Main application interface
- `POST /api/generate_from_endpoints` - Generate schemas from configuration
- `POST /api/generate_from_urls` - Generate schemas from URLs
- `GET /api/schemas` - List generated schemas
- `GET /api/schema/<filename>` - Retrieve specific schema
- `GET /api/download/<filename>` - Download schema file

### Configuration Format
```json
{
  "endpoints": [
    {
      "name": "endpoint_name",
      "url": "https://api.example.com/data",
      "method": "GET",
      "headers": {},
      "params": {}
    }
  ]
}
```

## Use Cases

### Development
- **API Documentation**: Generate comprehensive schemas for API documentation
- **Client Generation**: Create type-safe API clients from schemas
- **Form Generation**: Build dynamic forms based on API structure

### Testing
- **Mock Data**: Generate realistic test data matching API schemas
- **Validation**: Validate API responses against generated schemas
- **Contract Testing**: Ensure API consistency across versions

### Integration
- **Data Mapping**: Map data between different API structures
- **System Integration**: Understand external API structures for integration
- **Migration**: Analyze API changes during system migrations

## Quality & Reliability
- **Configurable safety**: `FLASK_DEBUG` defaults to off; temporary paths are not logged.
- **No secrets in repo**: configs use `api.example.com` placeholders; generated artifacts are gitignored.
- **Validation-first**: schema analyzer surfaces structure stats for fast sanity checks.
- **Resilient fetching**: user-agent and timeout handling to avoid common HTTP failures.
- **Stateless by design**: runs locally without external databases.

## Frontend Architecture (modular JS)
- **Core modules**: `app.js` (orchestration), `events.js` (pub/sub), `ui.js` (forms/UI state), `schema.js` (schema ops), `graphs.js` (D3/Chart.js visualizations), `search.js`, `notifications.js`, `validation.js`.
- **Event-driven**: loose coupling via a centralized event bus for extensibility.
- **UX tooling**: inline schema editing, validation, search, and visual graph views.

## Requirements

- Python 3.9+
- Flask 2.3.3+
- Werkzeug 2.3.7+
- Flask-Cors 4.0.0+
- Requests 2.31.0+

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/TheKingHippopotamus/schema_generator.git
   cd schema_generator
   ```

2. **Run the application**
   ```bash
   ./start_webapp.sh
   # or
   bash start_webapp.sh
   ```

## Configuration

### Endpoint Configuration
Edit `config/endpoints.json` to define your API endpoints:

```json
{
  "endpoints": [
    {
      "name": "user_profile",
      "url": "https://api.example.com/users/{user_id}",
      "method": "GET",
      "headers": {
        "Authorization": "Bearer {token}"
      },
      "params": {
        "include": "profile,settings"
      }
    }
  ]
}
```

### Environment Variables
- `SCHEMA_OUTPUT_DIR`: Custom output directory for schemas
- `MAX_RESPONSE_SIZE`: Maximum response size to process (default: 10MB)
- `REQUEST_TIMEOUT`: HTTP request timeout in seconds (default: 30)
- `FLASK_DEBUG`: Set to `true`/`1` to enable debug mode (default: off)

### Sample URLs to try (read-only)
- `https://api.github.com/users/octocat`
- `https://httpbin.org/json`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License with Distribution Restriction. 

**Usage Rights:**
- ✅ Personal use
- ✅ Educational use  
- ✅ Commercial use
- ✅ Modification for personal use

**Distribution Restrictions:**
- ❌ Public redistribution without permission
- ❌ Publishing on public repositories without permission
- ❌ Distribution through package managers without permission
- ❌ Including in commercial products without permission

**To request distribution permission, contact:** [@TheKingHippopotamus](https://github.com/TheKingHippopotamus)

See [LICENSE](LICENSE) file for full terms.

## Author

**TheKingHippopotamus**
- GitHub: [@TheKingHippopotamus](https://github.com/TheKingHippopotamus)
- Project: [Hippo Schema Generator](https://github.com/TheKingHippopotamus/schema_generator)

---

Made with ❤️ by TheKingHippopotamus# JSON_Schema_Generator
