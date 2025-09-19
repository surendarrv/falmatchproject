from flask import Flask, jsonify, request
from flask_cors import CORS
import pandas as pd
import os
from typing import List, Dict, Any
import json
import numpy as np
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'csv'}

# Create upload folder if it doesn't exist
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB max file size

# Global variables to store data
csv_data = []
matched_records = []
processing_status = {
    'is_processing': False,
    'progress': 0,
    'current_step': '',
    'total_records': 0,
    'processed_records': 0,
    'matches_found': 0
}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def clean_nan_values(obj):
    """Recursively clean NaN values from data structures for JSON serialization"""
    if isinstance(obj, dict):
        return {key: clean_nan_values(value) for key, value in obj.items()}
    elif isinstance(obj, list):
        return [clean_nan_values(item) for item in obj]
    elif pd.isna(obj) or (isinstance(obj, float) and np.isnan(obj)):
        return None
    else:
        return obj

def load_csv_data():
    """Load CSV data from the file"""
    global csv_data
    try:
        csv_path = 'Fal Mock data.csv'
        if not os.path.exists(csv_path):
            raise FileNotFoundError('CSV file not found')
        
        # Read CSV file
        df = pd.read_csv(csv_path)
        csv_data = df.to_dict('records')
        print(f"Loaded {len(csv_data)} records from CSV")
        return True
    except Exception as e:
        print(f"Error loading CSV: {str(e)}")
        return False

def perform_matching(limit_records=None):
    """
    Simplified DTCC Fail Receive and Deliver (R&D) Matching Algorithm
    
    Core matching criteria (required):
    - Security Number/CUSIP
    - Settlement Date
    - Account Number
    - Contra
    - Deliver/Receive (opposite)
    - Quantity (absolute value, no sign checking)
    
    Optional fields (ignored for matching):
    - Depository
    - Location
    
    Uses hash-based grouping for O(n) complexity instead of O(n²)
    """
    global matched_records, processing_status
    matches = []
    
    # Use all records or limit if specified
    if limit_records:
        data_to_process = csv_data[:limit_records]
    else:
        data_to_process = csv_data
    
    print(f"Starting simplified DTCC R&D matching for {len(data_to_process)} records...")
    
    # Group records by core matching criteria for efficient lookup
    buy_groups = {}  # Key: (security_number, settlement_date, account_number, contra)
    sell_groups = {}  # Key: (security_number, settlement_date, account_number, contra)
    
    # First pass: Group all records by core matching criteria (5% to 25% progress)
    processing_status['current_step'] = 'Grouping records by core matching criteria...'
    processing_status['progress'] = 5
    
    for i, record in enumerate(data_to_process):
        try:
            quantity = float(record['Quantity'])
            security_num = record['Security Number']
            
            # Make fields optional - use empty string if no data
            settlement_date = record.get('Settlement Date', record.get('Trade Date', ''))
            if pd.isna(settlement_date):
                settlement_date = ''
            
            account_number = record.get('Account Number', '')
            if pd.isna(account_number):
                account_number = ''
            
            contra = record.get('Contra', '')
            if pd.isna(contra):
                contra = ''
            
            depository = record.get('Depository', '')
            if pd.isna(depository):
                depository = ''
            
            location = record.get('Location', '')
            if pd.isna(location):
                location = ''
            
            deliver_receive = record.get('Receive/Deliver', '')
            if pd.isna(deliver_receive):
                deliver_receive = ''
            
            # Core matching key: (security_number, settlement_date, account_number, contra)
            # Depository and Location are now optional (ignored for matching)
            key = (security_num, settlement_date, account_number, contra)
            
            # Don't check quantity sign - just use absolute value
            abs_quantity = abs(quantity)
            
            if deliver_receive.lower() == 'deliver':  # Deliver orders
                if key not in buy_groups:
                    buy_groups[key] = []
                buy_groups[key].append({
                    'record': record,
                    'index': i,
                    'quantity': abs_quantity,
                    'deliver_receive': deliver_receive
                })
            elif deliver_receive.lower() == 'receive':  # Receive orders
                if key not in sell_groups:
                    sell_groups[key] = []
                sell_groups[key].append({
                    'record': record,
                    'index': i,
                    'quantity': abs_quantity,
                    'deliver_receive': deliver_receive
                })
        except (ValueError, TypeError):
            continue
        
        processing_status['processed_records'] = i + 1
        # Grouping phase: 5% to 25% (20% of total progress)
        processing_status['progress'] = 5 + int(20 * (i + 1) / len(data_to_process))
        
        # Update progress every 1000 records for better granularity
        if (i + 1) % 1000 == 0:
            processing_status['current_step'] = f'Grouping records... ({i + 1:,}/{len(data_to_process):,})'
    
    print(f"Grouped into {len(buy_groups)} buy groups and {len(sell_groups)} sell groups")
    
    # Second pass: Match buy and sell orders within each group (25% to 60% progress)
    processing_status['current_step'] = 'Matching one-to-many orders...'
    processing_status['progress'] = 25
    
    processed_buy_indices = set()
    processed_sell_indices = set()
    total_groups = len(buy_groups)
    processed_groups = 0
    
    for key in buy_groups:
        if key not in sell_groups:
            continue
            
        buy_orders = buy_groups[key]
        sell_orders = sell_groups[key]
        
        # Sort orders by quantity for better matching
        buy_orders.sort(key=lambda x: x['quantity'])
        sell_orders.sort(key=lambda x: x['quantity'])
        
        # Match buy orders with sell orders
        for buy_order in buy_orders:
            if buy_order['index'] in processed_buy_indices:
                continue
                
            remaining_quantity = buy_order['quantity']
            matching_sells = []
            
            for sell_order in sell_orders:
                if sell_order['index'] in processed_sell_indices:
                    continue
                
                # No need to check Deliver/Receive since we're already grouped by type
                available_quantity = sell_order['quantity']
                match_quantity = min(remaining_quantity, available_quantity)
                
                if match_quantity > 0:
                    matching_sells.append({
                        'record': sell_order['record'],
                        'index': sell_order['index'],
                        'quantity': match_quantity,
                        'original_quantity': sell_order['quantity']
                    })
                    
                    remaining_quantity -= match_quantity
                    
                    # If we've matched all of the buy quantity, stop looking
                    if remaining_quantity <= 0:
                        break
            
            # Create match if we found any sell orders
            if matching_sells:
                match_id = len(matches) + 1
                
                # Create the match record
                total_matched_quantity = sum(sell['quantity'] for sell in matching_sells)
                
                # Determine match type based on exact quantity matching
                # For exact match: buy quantity must equal sell quantity (not matched quantity)
                total_sell_quantity = sum(sell['original_quantity'] for sell in matching_sells)
                
                if len(matching_sells) == 1 and buy_order['quantity'] == total_sell_quantity:
                    match_type = "1-1"
                elif len(matching_sells) == 1:
                    match_type = "1-1 (Partial)"
                else:
                    # For multiple sell orders, check if buy quantity equals total sell quantity
                    if buy_order['quantity'] == total_sell_quantity:
                        match_type = f"1-{len(matching_sells)}"
                    else:
                        match_type = f"1-{len(matching_sells)} (Partial)"
                
                match = {
                    'id': match_id,
                    'buyRecord': buy_order['record'],
                    'sellRecords': [sell['record'] for sell in matching_sells],
                    'securityNumber': buy_order['record']['Security Number'],
                    'securityName': buy_order['record']['Security Name'],
                    'quantity': total_matched_quantity,
                    'originalBuyQuantity': buy_order['quantity'],
                    'matchType': match_type,
                    'contraAccount': buy_order['record']['Contra'],
                    'settlementDate': key[1],  # settlement_date
                    'accountNumber': key[2],    # account_number
                    'contra': key[3],          # contra
                    'matchStatus': 'Matched',
                    'sellDetails': [
                        {
                            'account': sell['record']['Account Name'],
                            'accountNumber': sell['record']['Account Number'],
                            'quantity': sell['quantity'],
                            'originalQuantity': sell['original_quantity']
                        }
                        for sell in matching_sells
                    ]
                }
                
                matches.append(match)
                
                # Mark records as processed
                processed_buy_indices.add(buy_order['index'])
                for sell in matching_sells:
                    processed_sell_indices.add(sell['index'])
        
        # Update progress for one-to-many matching (25% to 60%)
        processed_groups += 1
        if processed_groups % 10 == 0:  # Update every 10 groups
            progress_percent = 25 + int(35 * processed_groups / total_groups)
            processing_status['progress'] = progress_percent
            processing_status['current_step'] = f'Matching one-to-many orders... ({processed_groups}/{total_groups} groups)'
    
    # Third pass: Many-to-one matching (multiple buys to one sell) (60% to 90% progress)
    processing_status['current_step'] = 'Matching many-to-one orders...'
    processing_status['progress'] = 60
    
    # Reset processed indices for many-to-one matching
    processed_buy_indices_many = set()
    processed_sell_indices_many = set()
    total_sell_groups = len(sell_groups)
    processed_sell_groups = 0
    
    for key in sell_groups:
        if key not in buy_groups:
            continue
            
        buy_orders = buy_groups[key]
        sell_orders = sell_groups[key]
        
        # Sort orders by quantity for better matching
        buy_orders.sort(key=lambda x: x['quantity'])
        sell_orders.sort(key=lambda x: x['quantity'])
        
        # Match sell orders with multiple buy orders
        for sell_order in sell_orders:
            if sell_order['index'] in processed_sell_indices or sell_order['index'] in processed_sell_indices_many:
                continue
                
            remaining_quantity = sell_order['quantity']
            matching_buys = []
            
            for buy_order in buy_orders:
                if buy_order['index'] in processed_buy_indices or buy_order['index'] in processed_buy_indices_many:
                    continue
                
                # No need to check Deliver/Receive since we're already grouped by type
                available_quantity = buy_order['quantity']
                match_quantity = min(remaining_quantity, available_quantity)
                
                if match_quantity > 0:
                    matching_buys.append({
                        'record': buy_order['record'],
                        'index': buy_order['index'],
                        'quantity': match_quantity,
                        'original_quantity': buy_order['quantity']
                    })
                    
                    remaining_quantity -= match_quantity
                    
                    # If we've matched all of the sell quantity, stop looking
                    if remaining_quantity <= 0:
                        break
            
            # Create match if we found multiple buy orders (many-to-one)
            if len(matching_buys) > 1:
                match_id = len(matches) + 1
                
                # Create the match record
                total_matched_quantity = sum(buy['quantity'] for buy in matching_buys)
                
                # Determine match type for many-to-one based on exact quantity matching
                # For exact match: total buy quantity must equal sell quantity
                total_buy_quantity = sum(buy['original_quantity'] for buy in matching_buys)
                
                if total_buy_quantity == sell_order['quantity']:
                    match_type = f"{len(matching_buys)}-1"
                else:
                    match_type = f"{len(matching_buys)}-1 (Partial)"
                
                match = {
                    'id': match_id,
                    'buyRecords': [buy['record'] for buy in matching_buys],  # Multiple buy records
                    'sellRecord': sell_order['record'],  # Single sell record
                    'securityNumber': sell_order['record']['Security Number'],
                    'securityName': sell_order['record']['Security Name'],
                    'quantity': total_matched_quantity,
                    'originalSellQuantity': sell_order['quantity'],
                    'matchType': match_type,
                    'contraAccount': sell_order['record']['Contra'],
                    'settlementDate': key[1],  # settlement_date
                    'accountNumber': key[2],    # account_number
                    'contra': key[3],          # contra
                    'matchStatus': 'Matched',
                    'buyDetails': [
                        {
                            'account': buy['record']['Account Name'],
                            'accountNumber': buy['record']['Account Number'],
                            'quantity': buy['quantity'],
                            'originalQuantity': buy['original_quantity']
                        }
                        for buy in matching_buys
                    ]
                }
                
                matches.append(match)
                
                # Mark records as processed
                processed_sell_indices_many.add(sell_order['index'])
                for buy in matching_buys:
                    processed_buy_indices_many.add(buy['index'])
        
        # Update progress for many-to-one matching (60% to 90%)
        processed_sell_groups += 1
        if processed_sell_groups % 50 == 0:  # Update every 50 groups
            progress_percent = 60 + int(30 * processed_sell_groups / total_sell_groups)
            processing_status['progress'] = progress_percent
            processing_status['current_step'] = f'Matching many-to-one orders... ({processed_sell_groups}/{total_sell_groups} groups)'
    
    # Final progress update
    processing_status['progress'] = 95
    processing_status['current_step'] = 'Finalizing matches...'
    
    matched_records = matches
    print(f"Simplified DTCC R&D matching completed. Found {len(matches)} matches.")
    return matches

# API Routes

@app.route('/api/upload', methods=['POST'])
def upload_file():
    """Handle file upload"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            
            # Load the uploaded CSV data
            global csv_data
            df = pd.read_csv(filepath)
            csv_data = df.to_dict('records')
            
            # Clear previous matches completely
            global matched_records
            matched_records = []
            
            print(f"Uploaded and loaded {len(csv_data)} records from {filename}")
            print("Cleared all previous matches. Ready for new processing.")
            
            return jsonify({
                'success': True,
                'message': f'File uploaded successfully. Loaded {len(csv_data)} records. Previous matches cleared.',
                'filename': filename,
                'recordCount': len(csv_data),
                'matchesCleared': True
            })
        else:
            return jsonify({'error': 'Invalid file type. Please upload a CSV file.'}), 400
            
    except Exception as e:
        print(f"Upload error: {str(e)}")
        return jsonify({'error': f'Upload failed: {str(e)}'}), 500

@app.route('/api/data', methods=['GET'])
def get_data():
    """Get all CSV data (limited to first 100 records for preview)"""
    try:
        preview_data = csv_data[:100] if len(csv_data) > 100 else csv_data
        return jsonify({
            'totalRecords': len(csv_data),
            'data': preview_data
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/process', methods=['POST'])
def process_matches():
    """Start processing all records and find matches"""
    try:
        if not csv_data:
            return jsonify({'error': 'No CSV data loaded. Please upload a file first.'}), 400
        
        if processing_status['is_processing']:
            return jsonify({'error': 'Processing is already in progress.'}), 400
        
        # Start processing in background
        import threading
        thread = threading.Thread(target=background_processing)
        thread.daemon = True
        thread.start()
        
        return jsonify({
            'success': True,
            'message': 'Processing started. Use /api/progress to track progress.',
            'totalRecords': len(csv_data)
        })
    except Exception as e:
        print(f"Processing error: {str(e)}")
        return jsonify({'error': f'Processing failed: {str(e)}'}), 500

def background_processing():
    """Background processing function"""
    global processing_status, matched_records
    
    try:
        processing_status['is_processing'] = True
        processing_status['progress'] = 0
        processing_status['current_step'] = 'Starting processing...'
        processing_status['total_records'] = len(csv_data)
        processing_status['processed_records'] = 0
        processing_status['matches_found'] = 0
        
        print("Starting background processing of all records...")
        
        # Update progress
        processing_status['current_step'] = 'Grouping records by matching criteria...'
        processing_status['progress'] = 10
        
        # Perform matching
        matches = perform_matching()
        
        # Update final status
        processing_status['progress'] = 100
        processing_status['current_step'] = 'Processing completed!'
        processing_status['matches_found'] = len(matches)
        processing_status['processed_records'] = len(csv_data)
        
        print(f"Background processing completed. Found {len(matches)} matches.")
        
    except Exception as e:
        print(f"Background processing error: {str(e)}")
        processing_status['current_step'] = f'Error: {str(e)}'
        processing_status['progress'] = 0
    finally:
        processing_status['is_processing'] = False

@app.route('/api/progress', methods=['GET'])
def get_progress():
    """Get current processing progress"""
    return jsonify({
        'success': True,
        'status': processing_status
    })

@app.route('/api/matches', methods=['GET'])
def get_matches():
    """Get matched records with lazy loading support"""
    try:
        # Get query parameters for pagination
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 10))
        
        # Calculate start and end indices
        start_idx = (page - 1) * per_page
        end_idx = start_idx + per_page
        
        # Get the requested slice of matches
        limited_matches = matched_records[start_idx:end_idx]
        
        # Clean NaN values from the matches data
        cleaned_matches = clean_nan_values(limited_matches)
        
        return jsonify({
            'success': True,
            'matches': cleaned_matches,
            'totalMatches': len(matched_records),
            'page': page,
            'perPage': per_page,
            'showing': len(limited_matches),
            'hasMore': end_idx < len(matched_records)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/matches/all', methods=['GET'])
def get_all_matches():
    """Get all matched records for client-side filtering and pagination"""
    try:
        # Clean NaN values from all matches
        cleaned_matches = clean_nan_values(matched_records)
        
        return jsonify({
            'success': True,
            'matches': cleaned_matches,
            'totalMatches': len(matched_records)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/match', methods=['POST'])
def run_matching():
    """Perform matching algorithm"""
    try:
        matches = perform_matching()
        return jsonify({
            'success': True,
            'totalMatches': len(matches),
            'matches': matches
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get statistics about the data"""
    try:
        total_records = len(csv_data)
        total_matches = len(matched_records)
        unmatched_records = total_records - (total_matches * 2)
        match_rate = (total_matches * 2 / total_records * 100) if total_records > 0 else 0
        
        return jsonify({
            'totalRecords': total_records,
            'totalMatches': total_matches,
            'unmatchedRecords': unmatched_records,
            'matchRate': f"{match_rate:.2f}"
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'message': 'FAL Matching API is running',
        'dataLoaded': len(csv_data) > 0
    })

if __name__ == '__main__':
    print("Starting FAL Matching API...")
    
    # Clear all matches on startup
    matched_records = []
    print("Cleared all previous matches on startup.")
    
    # Load CSV data on startup (for reference only, no automatic matching)
    if load_csv_data():
        print("CSV data loaded successfully")
        print("Ready for processing. Upload a file and use /api/process endpoint to find matches.")
    else:
        print("Warning: Could not load CSV data")
    
    # Run the Flask app
    app.run(debug=True, host='0.0.0.0', port=5000)