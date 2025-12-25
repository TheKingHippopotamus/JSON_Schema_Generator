"""
main.py
=======

Main execution file for the Hippo Schema Generator.
This is the single entry point for running the application.

Copyright (c) 2025 TheKingHippopotamus
Licensed under MIT License with Distribution Restriction.
See LICENSE file for full terms.

Usage: Personal, educational, and commercial use permitted.
Distribution: Requires explicit permission from copyright holder.
Contact: https://github.com/TheKingHippopotamus
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from schema_generator.processor import process_endpoints, process_urls


def main():
    """Main function that handles user input and executes the appropriate functionality."""
    print("Choose option:")
    print("To generate from endpoints.json - press 1")
    print("To generate from URL - press 2")
    
    choice = input("Enter your choice (1 or 2): ")
    
    if choice == "1":
        print("Generating schemas from endpoints.json...")
        process_endpoints('config/finviz_endpoints.json')
    elif choice == "2":
        urls = []
        print("Enter URLs (press Enter after each URL, type 'done' when finished):")
        while True:
            url = input("URL: ").strip()
            if url.lower() == 'done' or url == '':
                break
            if url:
                urls.append(url)
        
        if not urls:
            print("No URLs provided. Exiting.")
            return
        
        print(f"Processing {len(urls)} URL(s)...")
        process_urls(urls)
    else:
        print("Invalid choice. Please run the script again and choose 1 or 2.")


if __name__ == "__main__":
    main()
