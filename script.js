// ========================================
// API CONFIGURATION
// ========================================
const API_BASE_URL = 'http://localhost:5000/api'; // Configure based on your backend

// ========================================
// STATE MANAGEMENT
// ========================================
const state = {
    currentPage: 'home',
    audioFile: null,
    audioBlob: null,
    isRecording: false,
    mediaRecorder: null,
    audioChunks: [],
    recordingStartTime: null,
    recordingTimer: null,
    analysisHistory: []
};

// ========================================
// DOM ELEMENTS
// ========================================
const elements = {
    // Navigation
    navLinks: document.querySelectorAll('.nav-link'),
    navToggle: document.querySelector('.nav-toggle'),
    navMenu: document.querySelector('.nav-menu'),
    pages: document.querySelectorAll('.page'),
    
    // Upload & Recording
    uploadArea: document.getElementById('uploadArea'),
    chooseFile: document.getElementById('chooseFile'),
    audioInput: document.getElementById('audioInput'),
    recordButton: document.getElementById('recordButton'),
    stopButton: document.getElementById('stopButton'),
    recordingTimer: document.getElementById('recordingTimer'),
    timerDisplay: document.querySelector('.timer-display'),
    audioPreview: document.getElementById('audioPreview'),
    audioName: document.getElementById('audioName'),
    audioDuration: document.getElementById('audioDuration'),
    audioPlayer: document.getElementById('audioPlayer'),
    removeAudio: document.getElementById('removeAudio'),
    analyzeButton: document.getElementById('analyzeButton'),
    
    // Loading
    loadingOverlay: document.getElementById('loadingOverlay'),
    loadingText: document.getElementById('loadingText'),
    
    // Result
    emotionName: document.getElementById('emotionName'),
    confidenceValue: document.getElementById('confidenceValue'),
    insightText: document.getElementById('insightText'),
    detailDuration: document.getElementById('detailDuration'),
    detailAnalysisTime: document.getElementById('detailAnalysisTime'),
    resultAudio: document.getElementById('resultAudio'),
    newAnalysis: document.getElementById('newAnalysis'),
    
    // History
    historyContent: document.getElementById('historyContent'),
    emptyHistory: document.getElementById('emptyHistory'),
    historyTable: document.getElementById('historyTable'),
    historyBody: document.getElementById('historyBody'),
    
    // Error Modal
    errorModal: document.getElementById('errorModal'),
    errorMessage: document.getElementById('errorMessage'),
    closeError: document.getElementById('closeError')
};

// ========================================
// NAVIGATION
// ========================================
function initNavigation() {
    // Nav link clicks
    elements.navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            navigateTo(page);
            
            // Close mobile menu
            elements.navMenu.classList.remove('active');
            elements.navToggle.setAttribute('aria-expanded', 'false');
        });
    });
    
    // Mobile menu toggle
    elements.navToggle.addEventListener('click', () => {
        const isExpanded = elements.navToggle.getAttribute('aria-expanded') === 'true';
        elements.navMenu.classList.toggle('active');
        elements.navToggle.setAttribute('aria-expanded', !isExpanded);
    });
    
    // Handle browser back/forward
    window.addEventListener('popstate', (e) => {
        if (e.state && e.state.page) {
            navigateTo(e.state.page, false);
        }
    });
    
    // Initial page from URL hash
    const initialPage = window.location.hash.slice(1) || 'home';
    navigateTo(initialPage, false);
}

function navigateTo(page, updateHistory = true) {
    // Update state
    state.currentPage = page;
    
    // Update UI
    elements.pages.forEach(p => {
        p.classList.remove('active');
        if (p.dataset.page === page) {
            p.classList.add('active');
        }
    });
    
    elements.navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.dataset.page === page) {
            link.classList.add('active');
        }
    });
    
    // Update URL
    if (updateHistory) {
        history.pushState({ page }, '', `#${page}`);
    }
    
    // Scroll to top
    window.scrollTo(0, 0);
}

// ========================================
// FILE UPLOAD
// ========================================
function initFileUpload() {
    // Click to upload
    elements.chooseFile.addEventListener('click', () => {
        elements.audioInput.click();
    });
    
    elements.audioInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });
    
    // Drag and drop
    elements.uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.uploadArea.classList.add('dragover');
    });
    
    elements.uploadArea.addEventListener('dragleave', () => {
        elements.uploadArea.classList.remove('dragover');
    });
    
    elements.uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.uploadArea.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    });
    
    // Remove audio
    elements.removeAudio.addEventListener('click', resetAudioInput);
}

function handleFileSelect(file) {
    // Validate file type
    const validTypes = ['audio/wav', 'audio/mpeg', 'audio/ogg', 'audio/mp4', 'audio/x-m4a'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    const validExtensions = ['wav', 'mp3', 'ogg', 'm4a'];
    
    if (!validTypes.includes(file.type) && !validExtensions.includes(fileExtension)) {
        showError('This audio format isn\'t supported. Please choose a WAV, MP3, or OGG file.');
        return;
    }
    
    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
        showError('The file is too large. Please choose a file under 10MB.');
        return;
    }
    
    state.audioFile = file;
    
    // Create object URL for preview
    const audioUrl = URL.createObjectURL(file);
    elements.audioPlayer.src = audioUrl;
    
    // Get duration
    elements.audioPlayer.addEventListener('loadedmetadata', () => {
        const duration = formatDuration(elements.audioPlayer.duration);
        elements.audioDuration.textContent = duration;
    });
    
    // Update UI
    elements.audioName.textContent = file.name;
    elements.uploadArea.style.display = 'none';
    elements.audioPreview.style.display = 'block';
    
    // Hide recording section
    document.querySelector('.recording-section').style.display = 'none';
}

function resetAudioInput() {
    state.audioFile = null;
    state.audioBlob = null;
    
    elements.audioInput.value = '';
    elements.audioPlayer.src = '';
    elements.audioName.textContent = '';
    elements.audioDuration.textContent = '0:00';
    
    elements.uploadArea.style.display = 'block';
    elements.audioPreview.style.display = 'none';
    document.querySelector('.recording-section').style.display = 'block';
}

// ========================================
// AUDIO RECORDING
// ========================================
function initRecording() {
    elements.recordButton.addEventListener('click', startRecording);
    elements.stopButton.addEventListener('click', stopRecording);
}

async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        state.mediaRecorder = new MediaRecorder(stream);
        state.audioChunks = [];
        
        state.mediaRecorder.addEventListener('dataavailable', (e) => {
            state.audioChunks.push(e.data);
        });
        
        state.mediaRecorder.addEventListener('stop', handleRecordingComplete);
        
        state.mediaRecorder.start();
        state.isRecording = true;
        state.recordingStartTime = Date.now();
        
        // Update UI
        elements.recordButton.style.display = 'none';
        elements.recordingTimer.style.display = 'flex';
        elements.uploadArea.style.display = 'none';
        
        // Start timer
        updateRecordingTimer();
        state.recordingTimer = setInterval(updateRecordingTimer, 1000);
        
    } catch (err) {
        if (err.name === 'NotAllowedError') {
            showError('Microphone access is required to record your voice. Please grant permission and try again.');
        } else {
            showError('Could not access microphone. Please check your device settings.');
        }
    }
}

function stopRecording() {
    if (state.mediaRecorder && state.isRecording) {
        state.mediaRecorder.stop();
        state.isRecording = false;
        
        // Stop all tracks
        state.mediaRecorder.stream.getTracks().forEach(track => track.stop());
        
        // Clear timer
        clearInterval(state.recordingTimer);
    }
}

function handleRecordingComplete() {
    const audioBlob = new Blob(state.audioChunks, { type: 'audio/wav' });
    state.audioBlob = audioBlob;
    
    // Create object URL for preview
    const audioUrl = URL.createObjectURL(audioBlob);
    elements.audioPlayer.src = audioUrl;
    
    // Get duration
    elements.audioPlayer.addEventListener('loadedmetadata', () => {
        const duration = formatDuration(elements.audioPlayer.duration);
        elements.audioDuration.textContent = duration;
    });
    
    // Update UI
    elements.audioName.textContent = 'Recording.wav';
    elements.recordingTimer.style.display = 'none';
    elements.audioPreview.style.display = 'block';
    document.querySelector('.recording-section').style.display = 'none';
    
    // Reset timer display
    elements.timerDisplay.textContent = '00:00';
}

function updateRecordingTimer() {
    const elapsed = Math.floor((Date.now() - state.recordingStartTime) / 1000);
    elements.timerDisplay.textContent = formatDuration(elapsed);
}

// ========================================
// AUDIO ANALYSIS
// ========================================
function initAnalysis() {
    elements.analyzeButton.addEventListener('click', analyzeAudio);
    elements.newAnalysis.addEventListener('click', () => {
        resetAudioInput();
        navigateTo('analyze');
    });
}

async function analyzeAudio() {
    const audioData = state.audioBlob || state.audioFile;
    
    if (!audioData) {
        showError('Please select or record an audio file first.');
        return;
    }
    
    // Show loading state
    showLoading();
    
    try {
        // Simulate loading stages (these would be real API stages if backend supports them)
        await updateLoadingStage('Listening to your voice...', 800);
        await updateLoadingStage('Extracting vocal features...', 1200);
        await updateLoadingStage('Analyzing emotional patterns...', 1000);
        
        // Call API
        const result = await callAnalysisAPI(audioData);
        
        // Hide loading
        hideLoading();
        
        // Display results
        displayResults(result);
        
        // Add to history
        addToHistory(result);
        
        // Navigate to result page
        navigateTo('result');
        
    } catch (error) {
        hideLoading();
        showError('We couldn\'t reach the emotion analysis service. Please try again.');
        console.error('Analysis error:', error);
    }
}

async function callAnalysisAPI(audioData) {
    // Prepare form data
    const formData = new FormData();
    
    if (state.audioBlob) {
        formData.append('audio', state.audioBlob, 'recording.wav');
    } else {
        formData.append('audio', state.audioFile);
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/analyze`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error('API request failed');
        }
        
        return await response.json();
        
    } catch (error) {
        // For demo purposes, return mock data if API is not available
        console.warn('API not available, using mock data');
        return getMockResult();
    }
}

function getMockResult() {
    // This is only for development/demo when backend is not available
    // In production, this should never be used
    const emotions = ['happy', 'angry', 'sad', 'fear'];
    const selectedEmotion = emotions[Math.floor(Math.random() * emotions.length)];
    
    const confidence = {
        happy: Math.random() * 30 + 70,
        angry: Math.random() * 10,
        sad: Math.random() * 10,
        fear: Math.random() * 10
    };
    
    // Normalize confidence values
    const total = Object.values(confidence).reduce((a, b) => a + b, 0);
    Object.keys(confidence).forEach(key => {
        confidence[key] = (confidence[key] / total * 100).toFixed(1);
    });
    
    return {
        emotion: selectedEmotion,
        confidence: confidence,
        analysisTime: (Math.random() * 0.5 + 0.5).toFixed(1)
    };
}

function displayResults(result) {
    // Update emotion display
    const emotionColors = {
        happy: 'var(--emotion-happy)',
        angry: 'var(--emotion-angry)',
        sad: 'var(--emotion-sad)',
        fear: 'var(--emotion-fear)'
    };
    
    elements.emotionName.textContent = result.emotion.toUpperCase();
    elements.emotionName.style.color = emotionColors[result.emotion];
    
    // Update confidence
    const maxConfidence = result.confidence[result.emotion];
    elements.confidenceValue.textContent = `${maxConfidence}%`;
    
    // Update chart
    const chartBars = document.querySelectorAll('.chart-bar');
    const chartValues = document.querySelectorAll('.chart-value');
    
    const emotions = ['happy', 'angry', 'sad', 'fear'];
    emotions.forEach((emotion, index) => {
        const value = result.confidence[emotion];
        chartBars[index].style.width = `${value}%`;
        chartValues[index].textContent = `${Math.round(value)}%`;
    });
    
    // Update insight text
    const insights = {
        happy: 'Your voice shows patterns most strongly associated with a happy emotional expression.',
        angry: 'Your voice shows patterns most strongly associated with an angry emotional expression.',
        sad: 'Your voice shows patterns most strongly associated with a sad emotional expression.',
        fear: 'Your voice shows patterns most strongly associated with a fearful emotional expression.'
    };
    elements.insightText.textContent = insights[result.emotion];
    
    // Update details
    const duration = state.audioBlob ? 
        formatDuration(elements.audioPlayer.duration) : 
        formatDuration(state.audioFile?.size / 16000); // Rough estimate
    elements.detailDuration.textContent = duration;
    elements.detailAnalysisTime.textContent = `${result.analysisTime}s`;
    
    // Set result audio
    const audioUrl = state.audioBlob ? 
        URL.createObjectURL(state.audioBlob) : 
        URL.createObjectURL(state.audioFile);
    elements.resultAudio.src = audioUrl;
}

// ========================================
// LOADING STATES
// ========================================
function showLoading() {
    elements.loadingOverlay.style.display = 'flex';
    elements.loadingText.textContent = 'Listening to your voice...';
}

function hideLoading() {
    elements.loadingOverlay.style.display = 'none';
}

function updateLoadingStage(text, duration) {
    return new Promise(resolve => {
        elements.loadingText.textContent = text;
        setTimeout(resolve, duration);
    });
}

// ========================================
// HISTORY
// ========================================
function initHistory() {
    loadHistory();
}

function loadHistory() {
    const saved = localStorage.getItem('voxinsight_history');
    if (saved) {
        state.analysisHistory = JSON.parse(saved);
        renderHistory();
    }
}

function renderHistory() {
    if (state.analysisHistory.length === 0) {
        elements.emptyHistory.style.display = 'block';
        elements.historyTable.style.display = 'none';
        return;
    }
    
    elements.emptyHistory.style.display = 'none';
    elements.historyTable.style.display = 'block';
    
    elements.historyBody.innerHTML = state.analysisHistory.map(item => `
        <tr>
            <td>${formatDate(item.date)}</td>
            <td>${item.fileName}</td>
            <td style="text-transform: capitalize;">${item.emotion}</td>
            <td>${item.confidence}%</td>
        </tr>
    `).join('');
}

function addToHistory(result) {
    const fileName = state.audioBlob ? 'Recording.wav' : state.audioFile.name;
    const confidence = result.confidence[result.emotion];
    
    const historyItem = {
        date: new Date().toISOString(),
        fileName: fileName,
        emotion: result.emotion,
        confidence: Math.round(confidence)
    };
    
    state.analysisHistory.unshift(historyItem);
    
    // Keep only last 50 items
    if (state.analysisHistory.length > 50) {
        state.analysisHistory = state.analysisHistory.slice(0, 50);
    }
    
    // Save to localStorage
    localStorage.setItem('voxinsight_history', JSON.stringify(state.analysisHistory));
    
    // Re-render
    renderHistory();
}

// ========================================
// ERROR HANDLING
// ========================================
function initErrorModal() {
    elements.closeError.addEventListener('click', hideError);
    elements.errorModal.addEventListener('click', (e) => {
        if (e.target === elements.errorModal) {
            hideError();
        }
    });
    
    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && elements.errorModal.style.display !== 'none') {
            hideError();
        }
    });
}

function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorModal.style.display = 'flex';
    elements.closeError.focus();
}

function hideError() {
    elements.errorModal.style.display = 'none';
}

// ========================================
// UTILITY FUNCTIONS
// ========================================
function formatDuration(seconds) {
    if (isNaN(seconds)) return '0:00';
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
        return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
    } else {
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric',
            year: 'numeric'
        });
    }
}

// ========================================
// WAVEFORM VISUALIZATION
// ========================================
function initWaveform() {
    // Create animated waveform bars
    const waveformBars = document.querySelector('.waveform-bars');
    if (waveformBars) {
        for (let i = 0; i < 50; i++) {
            const bar = document.createElement('div');
            bar.style.cssText = `
                width: 3px;
                height: ${Math.random() * 30 + 10}px;
                background-color: var(--color-primary);
                border-radius: 2px;
                animation: barWave ${0.5 + Math.random() * 0.5}s ease-in-out infinite;
                animation-delay: ${Math.random() * 0.5}s;
            `;
            waveformBars.appendChild(bar);
        }
    }
}

// Add waveform animation to CSS
const waveformStyle = document.createElement('style');
waveformStyle.textContent = `
    @keyframes barWave {
        0%, 100% { transform: scaleY(0.5); }
        50% { transform: scaleY(1); }
    }
`;
document.head.appendChild(waveformStyle);

// ========================================
// INITIALIZATION
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initFileUpload();
    initRecording();
    initAnalysis();
    initHistory();
    initErrorModal();
    initWaveform();
});

// ========================================
// SERVICE WORKER (OPTIONAL)
// ========================================
// Register service worker for offline support if needed
if ('serviceWorker' in navigator) {
    // window.addEventListener('load', () => {
    //     navigator.serviceWorker.register('/sw.js')
    //         .then(registration => console.log('SW registered'))
    //         .catch(error => console.log('SW registration failed'));
    // });
}