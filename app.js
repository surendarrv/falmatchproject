// FAL Matching Application - Frontend JavaScript

const API_BASE_URL = 'http://localhost:5000/api';

// DOM Elements
const fileInput = document.getElementById('fileInput');
const uploadArea = document.getElementById('uploadArea');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const uploadBtn = document.getElementById('uploadBtn');
const processing = document.getElementById('processing');
const messages = document.getElementById('messages');
const noData = document.getElementById('noData');
const resultsTable = document.getElementById('resultsTable');
const resultsBody = document.getElementById('resultsBody');

// Global variables
let selectedFile = null;
let currentPage = 1;
let totalMatches = 0;
let allMatches = []; // Store all matches for filtering
let filteredMatches = []; // Store filtered matches
let matchesPerPage = 10; // Client-side pagination
let allMatchesLoaded = false; // Track if all matches are loaded

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    // Don't load matches on startup - only show after file upload and processing
    showNoData();
});

function setupEventListeners() {
    // File input change
    fileInput.addEventListener('change', handleFileSelect);
    
    // Upload button click
    uploadBtn.addEventListener('click', uploadFile);
    
    // Drag and drop
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    uploadArea.addEventListener('click', () => fileInput.click());
    
    // Filter controls
    const matchTypeFilter = document.getElementById('matchTypeFilter');
    const clearFilters = document.getElementById('clearFilters');
    
    if (matchTypeFilter) {
        matchTypeFilter.addEventListener('change', applyFilters);
    }
    
    if (clearFilters) {
        clearFilters.addEventListener('click', clearAllFilters);
    }
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
            selectedFile = file;
            showFileInfo(file);
            showMessage(`✅ File selected: ${file.name}`, 'success');
        } else {
            showMessage('❌ Please select a CSV file', 'error');
            clearFile();
        }
    }
}

function handleDragOver(event) {
    event.preventDefault();
    uploadArea.classList.add('dragover');
}

function handleDragLeave(event) {
    event.preventDefault();
    uploadArea.classList.remove('dragover');
}

function handleDrop(event) {
    event.preventDefault();
    uploadArea.classList.remove('dragover');
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
        const file = files[0];
        if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
            selectedFile = file;
            showFileInfo(file);
            showMessage(`✅ File selected: ${file.name}`, 'success');
        } else {
            showMessage('❌ Please select a CSV file', 'error');
        }
    }
}

function showFileInfo(file) {
    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);
    fileInfo.style.display = 'block';
}

function clearFile() {
    selectedFile = null;
    fileInput.value = '';
    fileInfo.style.display = 'none';
    hideMessage();
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function uploadFile() {
    if (!selectedFile) {
        showMessage('❌ Please select a file first', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
        showProcessing(true);
        hideMessage();

        const response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            showMessage(`✅ ${result.message}`, 'success');
            
            // Clear any existing matches
            showNoData();
            
            // Show processing button
            showProcessingButton();
            showProcessing(false);
        } else {
            showMessage(`❌ Upload failed: ${result.error}`, 'error');
            showProcessing(false);
        }
    } catch (error) {
        showMessage(`❌ Upload error: ${error.message}`, 'error');
        showProcessing(false);
    }
}

function showProcessing(show) {
    processing.style.display = show ? 'block' : 'none';
    uploadBtn.disabled = show;
}

async function loadMatches() {
    try {
        const response = await fetch(`${API_BASE_URL}/matches`);
        const result = await response.json();

        if (response.ok) {
            if (result.matches && result.matches.length > 0) {
                displayMatches(result.matches);
                showMessage(`📊 Found ${result.totalMatches} matched pairs`, 'success');
            } else {
                // No matches found - show empty state
                showNoData();
            }
        } else {
            showMessage(`❌ Error loading matches: ${result.error}`, 'error');
            showNoData();
        }
    } catch (error) {
        console.log('Backend not available:', error.message);
        showNoData();
    }
}

function showTestData() {
    // Generate test matches for demonstration
    const testMatches = [
        {
            id: 1,
            securityName: "APPLE INC",
            securityNumber: "037833100",
            quantity: 100,
            buyRecord: {
                'Account Name': 'MERRILL LYNCH',
                'Account Number': '100161'
            },
            sellRecord: {
                'Account Name': 'GOLDMAN SACHS',
                'Account Number': '100200'
            },
            matchStatus: 'Matched'
        },
        {
            id: 2,
            securityName: "MICROSOFT CORP",
            securityNumber: "594918104",
            quantity: 50,
            buyRecord: {
                'Account Name': 'MORGAN STANLEY',
                'Account Number': '100300'
            },
            sellRecord: {
                'Account Name': 'JPMORGAN CHASE',
                'Account Number': '100400'
            },
            matchStatus: 'Matched'
        },
        {
            id: 3,
            securityName: "AMAZON COM INC",
            securityNumber: "023135106",
            quantity: 75,
            buyRecord: {
                'Account Name': 'WELLS FARGO',
                'Account Number': '100500'
            },
            sellRecord: {
                'Account Name': 'BANK OF AMERICA',
                'Account Number': '100600'
            },
            matchStatus: 'Matched'
        },
        {
            id: 4,
            securityName: "GOOGLE INC",
            securityNumber: "02079K305",
            quantity: 25,
            buyRecord: {
                'Account Name': 'CITIGROUP',
                'Account Number': '100700'
            },
            sellRecord: {
                'Account Name': 'DEUTSCHE BANK',
                'Account Number': '100800'
            },
            matchStatus: 'Matched'
        },
        {
            id: 5,
            securityName: "TESLA INC",
            securityNumber: "88160R101",
            quantity: 200,
            buyRecord: {
                'Account Name': 'UBS',
                'Account Number': '100900'
            },
            sellRecord: {
                'Account Name': 'CREDIT SUISSE',
                'Account Number': '101000'
            },
            matchStatus: 'Matched'
        }
    ];

    displayMatches(testMatches);
    showMessage('📊 Showing test data - Upload a CSV file to see real matches', 'success');
}

function displayMatches(matches) {
    try {
        console.log('Displaying matches:', matches); // Debug log
        
        // Store all matches for filtering
        if (currentPage === 1) {
            allMatches = [...matches];
        } else {
            allMatches = [...allMatches, ...matches];
        }
        
        // Apply filters if any
        applyFilters();
    } catch (error) {
        console.error('Error in displayMatches:', error);
        showNoData();
        showMessage('Error displaying matches. Check console for details.', 'error');
    }
}

function applyFiltersAndPagination(page = 1) {
    try {
        const matchTypeFilter = document.getElementById('matchTypeFilter');
        const selectedMatchType = matchTypeFilter ? matchTypeFilter.value : 'all';
        
        // Filter matches based on selected match type
        if (selectedMatchType === 'all') {
            filteredMatches = [...allMatches];
            } else if (selectedMatchType === 'one-to-many') {
                // Filter for one-to-many exact matches (1-2, 1-3, 1-4, etc.)
                filteredMatches = allMatches.filter(match => {
                    const matchType = match.matchType || '1-1';
                    return matchType.startsWith('1-') && matchType !== '1-1' && !matchType.includes('Partial');
                });
            } else if (selectedMatchType === 'one-to-many-partial') {
                // Filter for one-to-many partial matches
                filteredMatches = allMatches.filter(match => {
                    const matchType = match.matchType || '1-1';
                    return matchType.startsWith('1-') && matchType.includes('Partial');
                });
            } else if (selectedMatchType === 'many-to-one') {
                // Filter for many-to-one exact matches (2-1, 3-1, 4-1, etc.)
                filteredMatches = allMatches.filter(match => {
                    const matchType = match.matchType || '1-1';
                    return matchType.includes('-1') && !matchType.startsWith('1-') && !matchType.includes('Partial');
                });
            } else if (selectedMatchType === 'many-to-one-partial') {
                // Filter for many-to-one partial matches
                filteredMatches = allMatches.filter(match => {
                    const matchType = match.matchType || '1-1';
                    return matchType.includes('-1') && !matchType.startsWith('1-') && matchType.includes('Partial');
                });
            } else {
                filteredMatches = allMatches.filter(match => match.matchType === selectedMatchType);
            }
        
        // Calculate pagination
        const startIdx = (page - 1) * matchesPerPage;
        const endIdx = startIdx + matchesPerPage;
        const paginatedMatches = filteredMatches.slice(startIdx, endIdx);
        
        // Clear and redraw the table
        resultsBody.innerHTML = '';
        
        paginatedMatches.forEach((match, index) => {
            try {
                const row = document.createElement('tr');
                
                // Handle different match structures (new DTCC format vs old format)
                let sellInfo = '';
                let buyInfo = '';
                let matchType = match.matchType || '1-1';
                let quantity = match.quantity;
                let buyQuantity = match.originalBuyQuantity || match.quantity;
                let sellQuantity = 0;
                let contraAccount = match.contraAccount || 'N/A';
                let tradeDate = match.tradeDate || 'N/A';
                
                // Enhanced Buy Account Display (handle both single and multiple buy records)
                if (match.buyRecords && match.buyRecords.length > 1) {
                    // Many-to-one: Multiple buy records
                    buyInfo = `<strong>${match.buyRecords.length} Buy Orders:</strong><br>`;
                    match.buyRecords.forEach((buyRecord, idx) => {
                        const buyQty = parseFloat(buyRecord['Quantity'] || 0);
                        buyInfo += `
                            <div class="mb-1">
                                <small><strong>${idx + 1}.</strong> ${buyRecord['Account Name'] || 'N/A'}</small><br>
                                <small class="text-muted">${buyRecord['Account Number'] || 'N/A'} | Qty: ${buyQty.toFixed(2)}</small>
                            </div>
                        `;
                    });
                } else if (match.buyRecord) {
                    // One-to-many: Single buy record
                    buyInfo = `
                        <strong>${match.buyRecord['Account Name'] || 'N/A'}</strong><br>
                        <small class="text-muted">${match.buyRecord['Account Number'] || 'N/A'}</small><br>
                        <small class="text-info">Qty: ${parseFloat(match.buyRecord['Quantity'] || 0).toFixed(2)}</small>
                    `;
                } else {
                    buyInfo = '<em>No buy record data</em>';
                }
                
                // Enhanced Sell Account Display with detailed quantities
                if (match.sellRecords && match.sellRecords.length > 0) {
                    // One-to-many: Multiple sell records
                    sellQuantity = match.sellRecords.reduce((total, sellRecord) => {
                        return total + Math.abs(parseFloat(sellRecord['Quantity'] || 0));
                    }, 0);
                    
                    if (match.sellRecords.length === 1) {
                        // Single sell record
                        const sellRecord = match.sellRecords[0];
                        sellInfo = `
                            <strong>${sellRecord['Account Name'] || 'N/A'}</strong><br>
                            <small class="text-muted">${sellRecord['Account Number'] || 'N/A'}</small><br>
                            <small class="text-info">Qty: ${Math.abs(parseFloat(sellRecord['Quantity'] || 0)).toFixed(2)}</small>
                        `;
                    } else {
                        // Multiple sell records - show detailed breakdown
                        sellInfo = `<strong>${match.sellRecords.length} Sell Orders:</strong><br>`;
                        match.sellRecords.forEach((sellRecord, idx) => {
                            const sellQty = Math.abs(parseFloat(sellRecord['Quantity'] || 0));
                            sellInfo += `
                                <div class="mb-1">
                                    <small><strong>${idx + 1}.</strong> ${sellRecord['Account Name'] || 'N/A'}</small><br>
                                    <small class="text-muted">${sellRecord['Account Number'] || 'N/A'} | Qty: ${sellQty.toFixed(2)}</small>
                                </div>
                            `;
                        });
                    }
                } else if (match.sellRecord) {
                    // Many-to-one: Single sell record
                    sellQuantity = Math.abs(parseFloat(match.sellRecord['Quantity'] || 0));
                    sellInfo = `
                        <strong>${match.sellRecord['Account Name'] || 'N/A'}</strong><br>
                        <small class="text-muted">${match.sellRecord['Account Number'] || 'N/A'}</small><br>
                        <small class="text-info">Qty: ${sellQuantity.toFixed(2)}</small>
                    `;
                } else {
                    sellInfo = '<em>No sell record data</em>';
                }
                
                // Determine badge color based on match type
                let badgeClass = 'bg-primary';
                if (matchType === '1-1') {
                    badgeClass = 'bg-success';
                } else if (matchType.includes('Partial')) {
                    badgeClass = 'bg-warning';
                } else if (matchType.includes('1-')) {
                    badgeClass = 'bg-info'; // One-to-many
                } else if (matchType.includes('-1') && !matchType.startsWith('1-')) {
                    badgeClass = 'bg-secondary'; // Many-to-one
                }
                
                row.innerHTML = `
                    <td>${match.id || (startIdx + index + 1)}</td>
                    <td>${match.securityName || 'N/A'}</td>
                    <td>${match.securityNumber || 'N/A'}</td>
                    <td class="text-end">${parseFloat(buyQuantity || 0).toFixed(2)}</td>
                    <td class="text-end">${parseFloat(sellQuantity || 0).toFixed(2)}</td>
                    <td class="text-end">${parseFloat(quantity || 0).toFixed(2)}</td>
                    <td>${buyInfo}</td>
                    <td>${sellInfo}</td>
                    <td>
                        <span class="badge ${badgeClass}">${matchType}</span><br>
                        <small class="text-muted">Contra: ${contraAccount}</small><br>
                        <small class="text-muted">Date: ${tradeDate}</small>
                    </td>
                `;
                resultsBody.appendChild(row);
            } catch (rowError) {
                console.error(`Error displaying match ${index}:`, rowError, match);
            }
        });

        // Update pagination info and controls
        updateClientPaginationInfo(page, filteredMatches.length);
        updatePaginationControls(page, filteredMatches.length);
        
        noData.style.display = 'none';
        resultsTable.style.display = 'block';
    } catch (error) {
        console.error('Error applying filters and pagination:', error);
    }
}

function applyFilters() {
    // Reset to page 1 when filters change
    applyFiltersAndPagination(1);
}

function clearAllFilters() {
    const matchTypeFilter = document.getElementById('matchTypeFilter');
    if (matchTypeFilter) {
        matchTypeFilter.value = 'all';
    }
    applyFilters();
}

function updateClientPaginationInfo(page, totalFiltered) {
    const startIdx = (page - 1) * matchesPerPage + 1;
    const endIdx = Math.min(page * matchesPerPage, totalFiltered);
    
    const paginationInfo = document.createElement('div');
    paginationInfo.className = 'text-center mt-3 pagination-info';
    paginationInfo.innerHTML = `
        <small class="text-muted">
            Showing ${startIdx}-${endIdx} of ${totalFiltered} filtered matches
            ${totalFiltered !== allMatches.length ? `(from ${allMatches.length} total)` : ''}
        </small>
    `;
    
    // Remove existing pagination info
    const existing = document.querySelector('.pagination-info');
    if (existing) {
        existing.remove();
    }
    
    resultsTable.parentElement.appendChild(paginationInfo);
}

function updatePaginationControls(page, totalFiltered) {
    const totalPages = Math.ceil(totalFiltered / matchesPerPage);
    
    // Remove existing pagination controls
    const existingControls = document.querySelector('.pagination-controls');
    if (existingControls) {
        existingControls.remove();
    }
    
    if (totalPages <= 1) {
        return; // No pagination needed
    }
    
    const paginationControls = document.createElement('div');
    paginationControls.className = 'text-center mt-3 pagination-controls';
    
    let controlsHTML = '<nav><ul class="pagination justify-content-center">';
    
    // Previous button
    if (page > 1) {
        controlsHTML += `<li class="page-item"><a class="page-link" href="#" onclick="applyFiltersAndPagination(${page - 1}); return false;">Previous</a></li>`;
    } else {
        controlsHTML += `<li class="page-item disabled"><span class="page-link">Previous</span></li>`;
    }
    
    // Page numbers
    const startPage = Math.max(1, page - 2);
    const endPage = Math.min(totalPages, page + 2);
    
    for (let i = startPage; i <= endPage; i++) {
        if (i === page) {
            controlsHTML += `<li class="page-item active"><span class="page-link">${i}</span></li>`;
        } else {
            controlsHTML += `<li class="page-item"><a class="page-link" href="#" onclick="applyFiltersAndPagination(${i}); return false;">${i}</a></li>`;
        }
    }
    
    // Next button
    if (page < totalPages) {
        controlsHTML += `<li class="page-item"><a class="page-link" href="#" onclick="applyFiltersAndPagination(${page + 1}); return false;">Next</a></li>`;
    } else {
        controlsHTML += `<li class="page-item disabled"><span class="page-link">Next</span></li>`;
    }
    
    controlsHTML += '</ul></nav>';
    paginationControls.innerHTML = controlsHTML;
    
    resultsTable.parentElement.appendChild(paginationControls);
}

function showNoData() {
    noData.style.display = 'block';
    resultsTable.style.display = 'none';
}

function showProcessingButton() {
    const processingBtn = document.createElement('div');
    processingBtn.className = 'text-center mt-4';
    processingBtn.innerHTML = `
        <button id="processBtn" class="btn btn-primary btn-lg">
            <i class="fas fa-cogs me-2"></i>
            Process All Records & Find Matches
        </button>
        <p class="text-muted mt-2">This will process all records and find DTCC R&D matches</p>
    `;
    
    // Remove existing processing button if any
    const existingBtn = document.getElementById('processBtn');
    if (existingBtn) {
        existingBtn.parentElement.remove();
    }
    
    // Add new button
    document.getElementById('resultsTable').parentElement.appendChild(processingBtn);
    
    // Add event listener
    document.getElementById('processBtn').addEventListener('click', processMatches);
}

async function processMatches() {
    const processBtn = document.getElementById('processBtn');
    const originalText = processBtn.innerHTML;
    
    try {
        processBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Starting...';
        processBtn.disabled = true;
        
        showMessage('🔄 Starting processing of all records...', 'info');
        
        const response = await fetch(`${API_BASE_URL}/process`, {
            method: 'POST'
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showMessage(`✅ ${result.message}`, 'success');
            
            // Show progress bar
            showProgressBar();
            
            // Start polling for progress
            pollProgress();
            
            // Remove processing button
            processBtn.parentElement.remove();
        } else {
            showMessage(`❌ Processing failed: ${result.error}`, 'error');
        }
    } catch (error) {
        showMessage(`❌ Processing error: ${error.message}`, 'error');
    } finally {
        processBtn.innerHTML = originalText;
        processBtn.disabled = false;
    }
}

function showProgressBar() {
    const progressContainer = document.createElement('div');
    progressContainer.id = 'progressContainer';
    progressContainer.className = 'mt-4';
    progressContainer.innerHTML = `
        <div class="card">
            <div class="card-body">
                <h5 class="card-title">
                    <i class="fas fa-cogs me-2"></i>
                    Processing DTCC R&D Matches
                </h5>
                <div class="progress mb-3" style="height: 25px;">
                    <div id="progressBar" class="progress-bar progress-bar-striped progress-bar-animated" 
                         role="progressbar" style="width: 0%">
                        <span id="progressText">0%</span>
                    </div>
                </div>
                    <div id="progressDetails" class="text-muted">
                        <small>Initializing...</small>
                    </div>
                    <div id="progressStats" class="mt-2">
                        <small class="text-muted">
                            Records: <span id="processedRecords">0</span> / <span id="totalRecords">0</span> | 
                            Matches Found: <span id="matchesFound">0</span>
                        </small>
                    </div>
                    <div id="progressPhase" class="mt-1">
                        <small class="text-info">
                            <i class="fas fa-info-circle me-1"></i>
                            <span id="currentPhase">Starting processing...</span>
                        </small>
                    </div>
            </div>
        </div>
    `;
    
    // Remove existing progress container
    const existing = document.getElementById('progressContainer');
    if (existing) {
        existing.remove();
    }
    
    document.getElementById('resultsTable').parentElement.appendChild(progressContainer);
}

async function pollProgress() {
    const progressBar = document.getElementById('progressBar');
    const progressText = document.getElementById('progressText');
    const progressDetails = document.getElementById('progressDetails');
    const processedRecords = document.getElementById('processedRecords');
    const totalRecords = document.getElementById('totalRecords');
    const matchesFound = document.getElementById('matchesFound');
    const currentPhase = document.getElementById('currentPhase');
    
    const pollInterval = setInterval(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/progress`);
            const result = await response.json();
            
            if (response.ok && result.status) {
                const status = result.status;
                
                // Update progress bar
                progressBar.style.width = `${status.progress}%`;
                progressText.textContent = `${status.progress}%`;
                
                // Update details
                progressDetails.innerHTML = `<small>${status.current_step}</small>`;
                
                // Update stats
                processedRecords.textContent = status.processed_records || 0;
                totalRecords.textContent = status.total_records || 0;
                matchesFound.textContent = status.matches_found || 0;
                
                // Update phase information based on progress
                let phaseText = '';
                if (status.progress < 25) {
                    phaseText = 'Phase 1: Grouping records by matching criteria';
                } else if (status.progress < 60) {
                    phaseText = 'Phase 2: Matching one-to-many orders';
                } else if (status.progress < 90) {
                    phaseText = 'Phase 3: Matching many-to-one orders';
                } else if (status.progress < 100) {
                    phaseText = 'Phase 4: Finalizing matches';
                } else {
                    phaseText = 'Processing completed!';
                }
                currentPhase.textContent = phaseText;
                
                // Check if processing is complete
                if (!status.is_processing && status.progress === 100) {
                    clearInterval(pollInterval);
                    
                    // Remove progress bar
                    const progressContainer = document.getElementById('progressContainer');
                    if (progressContainer) {
                        progressContainer.remove();
                    }
                    
                    // Show completion message
                    showMessage(`✅ Processing completed! Found ${status.matches_found} DTCC R&D matches.`, 'success');
                    
                    // Load first page of matches
                    currentPage = 1;
                    await loadMatches();
                } else if (!status.is_processing && status.progress === 0) {
                    // Processing failed
                    clearInterval(pollInterval);
                    
                    const progressContainer = document.getElementById('progressContainer');
                    if (progressContainer) {
                        progressContainer.remove();
                    }
                    
                    showMessage(`❌ Processing failed: ${status.current_step}`, 'error');
                }
            }
        } catch (error) {
            console.error('Error polling progress:', error);
        }
    }, 500); // Poll every 500ms for smoother progress updates
}

async function loadMatches(page = 1) {
    try {
        // If we haven't loaded all matches yet, load them first
        if (!allMatchesLoaded) {
            showMessage('🔄 Loading all matches for filtering...', 'info');
            
            const response = await fetch(`${API_BASE_URL}/matches/all`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const result = await response.json();
            console.log('All matches loaded:', result); // Debug log
            
            if (result.success && result.matches && result.matches.length > 0) {
                allMatches = result.matches;
                totalMatches = result.totalMatches;
                allMatchesLoaded = true;
                
                showMessage(`✅ Loaded ${totalMatches} matches. Ready for filtering!`, 'success');
            } else {
                showNoData();
                showMessage('No matches found. Upload a file and process to find DTCC R&D matches.', 'info');
                return;
            }
        }
        
        // Apply filters and pagination
        applyFiltersAndPagination(page);
        
    } catch (error) {
        console.error('Error loading matches:', error);
        showNoData();
        showMessage(`Error loading matches: ${error.message}`, 'error');
    }
}

// Old pagination functions removed - now using client-side pagination

function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = type === 'success' ? 'success-message' : 'error-message';
    messageDiv.innerHTML = message;
    
    messages.innerHTML = '';
    messages.appendChild(messageDiv);
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
        setTimeout(() => {
            if (messages.contains(messageDiv)) {
                messages.removeChild(messageDiv);
            }
        }, 5000);
    }
}

function hideMessage() {
    messages.innerHTML = '';
}

// Test API connection on load
async function testConnection() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        const result = await response.json();
        
        if (response.ok) {
            console.log('✅ Backend connection successful:', result);
        } else {
            console.error('❌ Backend connection failed:', result);
        }
    } catch (error) {
        console.error('❌ Backend connection error:', error);
    }
}

// Test connection when page loads
testConnection();
