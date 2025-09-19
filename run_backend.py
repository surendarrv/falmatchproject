#!/usr/bin/env python3
"""
FAL Matching Backend Server
Run this script to start the Flask backend server
"""

import sys
import os
import subprocess

def check_python_version():
    """Check if Python version is compatible"""
    if sys.version_info < (3, 7):
        print("Error: Python 3.7 or higher is required")
        sys.exit(1)
    print(f"Python version: {sys.version}")

def install_requirements():
    """Install required packages"""
    print("Installing required packages...")
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        print("Requirements installed successfully")
    except subprocess.CalledProcessError as e:
        print(f"Error installing requirements: {e}")
        sys.exit(1)

def check_csv_file():
    """Check if CSV file exists"""
    csv_file = "Fal Mock data.csv"
    if not os.path.exists(csv_file):
        print(f"Error: CSV file '{csv_file}' not found in current directory")
        print("Please ensure the CSV file is in the same directory as this script")
        sys.exit(1)
    print(f"CSV file found: {csv_file}")

def main():
    """Main function to start the backend"""
    print("=" * 50)
    print("FAL Matching Backend Server")
    print("=" * 50)
    
    # Check Python version
    check_python_version()
    
    # Check if CSV file exists
    check_csv_file()
    
    # Install requirements
    install_requirements()
    
    # Start the Flask app
    print("\nStarting Flask server...")
    print("Backend will be available at: http://localhost:5000")
    print("API endpoints:")
    print("  - GET  /api/health     - Health check")
    print("  - GET  /api/data       - Get CSV data preview")
    print("  - GET  /api/matches    - Get matched records")
    print("  - POST /api/match      - Run matching algorithm")
    print("  - GET  /api/stats      - Get statistics")
    print("\nPress Ctrl+C to stop the server")
    print("=" * 50)
    
    try:
        from app import app
        app.run(debug=True, host='0.0.0.0', port=5000)
    except KeyboardInterrupt:
        print("\nServer stopped by user")
    except Exception as e:
        print(f"Error starting server: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
