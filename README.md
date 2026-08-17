# VoxInsight - Speech Emotion Recognition

An AI-powered speech analysis system that interprets vocal patterns to identify emotional expression using deep learning.

## Features

- **Voice Input**: Upload audio files or record directly from your microphone
- **Real-time Analysis**: Instant emotion prediction with confidence scores
- **Four Emotion Detection**: Happy, Angry, Sad, Fear
- **Professional UI**: Clean, modern interface designed for usability
- **Analysis History**: Track your previous voice analyses
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices

## Technology Stack

### Frontend
- HTML5, CSS3, JavaScript (ES6+)
- No external frameworks - pure vanilla JavaScript for optimal performance
- CSS Variables for easy theming
- Responsive design with mobile-first approach

### Backend
- Flask (Python web framework)
- TensorFlow/Keras for deep learning
- Librosa for audio feature extraction
- NumPy for numerical operations

## Project Structure

```
SPEECH EMOTION RECOGNITION/
├── index.html          # Main HTML file with all pages
├── style.css           # Complete styling with CSS variables
├── script.js           # Frontend JavaScript logic
├── app.py              # Flask backend server
├── requirements.txt    # Python dependencies
└── README.md          # This file
```

## Setup Instructions

### Prerequisites
- Python 3.8 or higher
- Node.js (optional, for development tools)
- Modern web browser

### Backend Setup

1. **Install Python dependencies:**
```bash
pip install -r requirements.txt
```

2. **Run the Flask server:**
```bash
python app.py
```

The backend will start on `http://localhost:5000`

### Frontend Setup

1. **Open the application:**
Simply open `index.html` in a modern web browser, or serve it using a local server:
```bash
# Using Python
python -m http.server 8000

# Using Node.js (if you have http-server installed)
npx http-server
```

2. **Configure API URL:**
If your backend is running on a different port or URL, update the `API_BASE_URL` in `script.js`:
```javascript
const API_BASE_URL = 'http://localhost:5000/api';
```

## Usage

### Analyzing Voice

1. **Upload Audio File:**
   - Click "Choose Audio" to select a file
   - Drag and drop an audio file onto the upload area
   - Supported formats: WAV, MP3, OGG, M4A

2. **Record Voice:**
   - Click "Start Recording" to begin
   - Grant microphone permission when prompted
   - Click "Stop" when finished

3. **Analyze:**
   - Click "Analyze Emotion" to process the audio
   - View the results with confidence scores

### Navigation

- **Home**: Landing page with product information
- **Analyze**: Main application page for voice analysis
- **How It Works**: Explanation of the AI pipeline
- **History**: View previous analyses
- **About**: Model and dataset information

## Model Information

- **Dataset**: RAVDESS (Ryerson Audio-Visual Database of Emotional Speech and Song)
- **Model**: Deep Learning Neural Network
- **Features**: MFCC, Chroma, Mel-spectrogram
- **Output**: Happy, Angry, Sad, Fear with confidence scores

## API Endpoints

### POST /api/analyze
Analyze audio file for emotion prediction.

**Request:** Multipart form data with audio file

**Response:**
```json
{
  "emotion": "happy",
  "confidence": {
    "happy": 92.4,
    "angry": 4.0,
    "sad": 2.0,
    "fear": 1.6
  },
  "analysisTime": 0.8
}
```

### GET /api/health
Health check endpoint.

### GET /api/model/info
Get model information.

## Design System

The application uses a professional color scheme with CSS variables for easy customization:

- **Primary**: #3b82f6 (Blue)
- **Background**: #0f172a (Dark Navy)
- **Surface**: #1e293b (Charcoal)
- **Text**: #f1f5f9 (Light Gray)

### Emotion Colors
- **Happy**: #10b981 (Green)
- **Angry**: #ef4444 (Red)
- **Sad**: #3b82f6 (Blue)
- **Fear**: #8b5cf6 (Purple)

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Accessibility

The application follows WCAG 2.1 guidelines:
- Semantic HTML structure
- Keyboard navigation support
- ARIA labels for screen readers
- Focus indicators
- Sufficient color contrast
- Responsive text sizing

## Security Notes

- No sensitive data is stored permanently
- Audio files are processed and deleted
- LocalStorage used only for analysis history
- No external API calls or tracking

## Future Enhancements

- [ ] Add real-time waveform visualization
- [ ] Support for additional emotions
- [ ] Batch audio processing
- [ ] Export analysis reports
- [ ] User authentication and cloud storage
- [ ] Advanced audio preprocessing options

## Troubleshooting

### Microphone not working
- Check browser permissions
- Ensure HTTPS (required for microphone access in some browsers)
- Try a different browser

### API connection errors
- Verify Flask server is running
- Check API_BASE_URL in script.js
- Ensure no firewall blocking the connection

### Audio format not supported
- Use WAV format for best compatibility
- Convert files using online tools if needed

## License

This project is for educational and research purposes.

## Credits

- RAVDESS Dataset for training data
- Librosa for audio processing
- TensorFlow for deep learning
- Flask for web framework

---

**Note**: This is a demonstration project. The emotion predictions are AI classifications and should not be used for clinical or diagnostic purposes.