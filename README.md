# FAL Matching Application

A comprehensive DTCC Fail Receive and Deliver (R&D) matching application that processes CSV data to find matching buy and sell records based on configurable criteria.

## 🚀 Features

- **CSV File Upload**: Upload and process large CSV files with financial transaction data
- **Advanced Matching Algorithm**: Implements DTCC R&D matching logic with configurable criteria
- **Real-time Processing**: Background processing with progress tracking and status updates
- **Interactive UI**: Modern web interface with filtering and pagination
- **Match Type Classification**: Distinguishes between exact and partial matches
- **Detailed Reporting**: Comprehensive match details with account information

## 📋 Matching Criteria

The application uses simplified matching criteria for DTCC R&D processing:

### Core Matching Fields (Required)
- **Security Number/CUSIP**: Unique security identifier
- **Settlement Date**: Trade settlement date
- **Account Number**: Trading account identifier
- **Contra**: Contra account number
- **Deliver/Receive**: Opposite transaction types (Deliver vs Receive)
- **Quantity**: Absolute quantity matching (ignores sign)

### Optional Fields (Ignored for Matching)
- **Depository**: Depository information
- **Location**: Location details

## 🎯 Match Types

The system identifies and classifies matches as:

- **1-1 (Exact)**: Single buy and sell with identical quantities
- **1-1 (Partial)**: Single buy and sell with different quantities
- **1-N (Exact)**: One buy matched with multiple sells, total quantities equal
- **1-N (Partial)**: One buy matched with multiple sells, total quantities differ
- **N-1 (Exact)**: Multiple buys matched with one sell, total quantities equal
- **N-1 (Partial)**: Multiple buys matched with one sell, total quantities differ

## 🛠️ Technology Stack

### Backend
- **Python 3.7+**
- **Flask**: Web framework
- **Pandas**: Data processing and analysis
- **NumPy**: Numerical computations
- **Flask-CORS**: Cross-origin resource sharing

### Frontend
- **HTML5/CSS3**: Modern web interface
- **JavaScript (ES6+)**: Interactive functionality
- **Bootstrap 5**: Responsive UI framework
- **Font Awesome**: Icons

## 📦 Installation

### Prerequisites
- Python 3.7 or higher
- pip (Python package installer)

### Setup
1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd FalMatch
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Start the backend server:
   ```bash
   python app.py
   ```

4. Start the frontend server (in a new terminal):
   ```bash
   python serve_frontend.py
   ```

5. Open your browser and navigate to:
   ```
   http://localhost:8080
   ```

## 🚀 Usage

1. **Upload CSV File**: Use the file upload interface to select your CSV file
2. **Process Matches**: Click "Process Matches" to run the matching algorithm
3. **Monitor Progress**: Watch the real-time progress bar and status updates
4. **View Results**: Browse through the matched records in the interactive table
5. **Filter Results**: Use the match type filter to view specific categories
6. **Export Data**: Access detailed match information for further analysis

## 📊 API Endpoints

### Backend API (Port 5000)

- `POST /api/upload` - Upload CSV file
- `POST /api/process` - Start matching process
- `GET /api/progress` - Get processing status
- `GET /api/matches` - Get paginated matches
- `GET /api/matches/all` - Get all matches
- `GET /api/health` - Health check

### Frontend (Port 8080)

- `GET /` - Main application interface

## 📁 Project Structure

```
FalMatch/
├── app.py                 # Flask backend application
├── serve_frontend.py      # Frontend server
├── index.html            # Main HTML interface
├── app.js               # Frontend JavaScript
├── requirements.txt     # Python dependencies
├── README.md           # Project documentation
├── .gitignore         # Git ignore rules
└── Fal Mock data.csv  # Sample data file
```

## 🔧 Configuration

### Backend Configuration
- **Port**: 5000 (configurable in app.py)
- **Debug Mode**: Enabled for development
- **CORS**: Enabled for cross-origin requests

### Frontend Configuration
- **Port**: 8080 (configurable in serve_frontend.py)
- **API Base URL**: http://localhost:5000

## 📈 Performance

- **Processing Speed**: Optimized O(n) hash-based grouping algorithm
- **Memory Efficiency**: Streaming CSV processing for large files
- **Scalability**: Handles datasets with 100,000+ records
- **Real-time Updates**: Progress tracking with 500ms polling intervals

## 🧪 Testing

The application includes sample data (`Fal Mock data.csv`) for testing:
- **Total Records**: 99,999
- **Expected Matches**: 55 DTCC R&D matches
- **Match Distribution**: 11 exact, 44 partial matches

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the API endpoints

## 🔄 Version History

- **v1.0.0**: Initial release with basic matching functionality
- **v1.1.0**: Added simplified matching criteria and improved UI
- **v1.2.0**: Enhanced match type classification and filtering
- **v1.3.0**: Corrected exact vs partial match logic

---

**Note**: This application is designed for DTCC Fail Receive and Deliver (R&D) processing and should be used in accordance with relevant financial regulations and compliance requirements.