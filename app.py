"""
VoxInsight - Speech Emotion Recognition Backend
Flask API server for emotion prediction from audio
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import librosa
import os
from werkzeug.utils import secure_filename
import time
import logging

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configuration
UPLOAD_FOLDER = 'temp_uploads'
ALLOWED_EXTENSIONS = {'wav', 'mp3', 'ogg', 'm4a'}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_FILE_SIZE

# Create upload folder if it doesn't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Global variables for model
model = None
EMOTIONS = ['happy', 'angry', 'sad', 'fear']


def load_emotion_model():
    """Load the pre-trained emotion recognition model"""
    global model
    try:
        # Only import TensorFlow if model file exists
        if os.path.exists('emotion_model.h5'):
            try:
                from tensorflow.keras.models import load_model
                model = load_model('emotion_model.h5')
                logger.info("Model loaded successfully")
            except ImportError:
                logger.warning("TensorFlow not installed. Using mock predictions.")
                model = None
        else:
            logger.info("Model file not found. Using mock predictions.")
            model = None
    except Exception as e:
        logger.error(f"Error loading model: {e}")
        model = None


def allowed_file(filename):
    """Check if file has allowed extension"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def validate_audio_content(filepath):
    """Validate that the file contains actual audio content"""
    try:
        y, sr = librosa.load(filepath, sr=22050, duration=0.1)
        if len(y) == 0:
            return False
        return True
    except Exception:
        return False


def extract_features(audio_path):
    """
    Extract audio features for emotion recognition
    This is a placeholder - implement actual feature extraction based on your model
    """
    try:
        # Load audio file with error handling for short files
        y, sr = librosa.load(audio_path, sr=22050)
        
        # Handle short audio files
        if len(y) < 0.5 * sr:  # Less than 0.5 seconds
            logger.warning("Audio file too short")
            return None
        
        # Ensure we have enough audio (pad if needed)
        target_length = 3 * sr  # 3 seconds
        if len(y) < target_length:
            # Pad with zeros
            y = np.pad(y, (0, int(target_length - len(y))))
        else:
            # Trim to target length
            y = y[:target_length]
        
        # Extract features (example features - adjust based on your model)
        mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
        mfccs_scaled = np.mean(mfccs.T, axis=0)
        
        # Chroma feature
        chroma = librosa.feature.chroma_stft(y=y, sr=sr)
        chroma_scaled = np.mean(chroma.T, axis=0)
        
        # Mel-frequency cepstral coefficients
        mel = librosa.feature.melspectrogram(y=y, sr=sr)
        mel_scaled = np.mean(mel.T, axis=0)
        
        # Combine features
        features = np.concatenate([mfccs_scaled, chroma_scaled, mel_scaled])
        
        return features.reshape(1, -1)
    except Exception as e:
        logger.error(f"Error extracting features: {e}")
        return None


def predict_emotion(features):
    """
    Predict emotion from audio features
    """
    if model is not None:
        try:
            # Get predictions from model
            predictions = model.predict(features)
            probabilities = predictions[0]
            
            # Create emotion dictionary
            emotion_probs = {emotion: float(prob) for emotion, prob in zip(EMOTIONS, probabilities)}
            
            # Get top emotion
            top_emotion = EMOTIONS[np.argmax(probabilities)]
            
            return top_emotion, emotion_probs
        except Exception as e:
            logger.error(f"Error predicting emotion: {e}")
    
    # Fallback to mock predictions if model is not available
    return mock_prediction()


def mock_prediction():
    """
    Generate mock predictions for testing when model is not available
    """
    # Generate random probabilities
    probs = np.random.dirichlet(np.ones(len(EMOTIONS)))
    emotion_probs = {emotion: float(prob) for emotion, prob in zip(EMOTIONS, probs)}
    
    # Get top emotion
    top_emotion = EMOTIONS[np.argmax(probs)]
    
    return top_emotion, emotion_probs


@app.route('/api/analyze', methods=['POST'])
def analyze_audio():
    """
    Analyze audio file for emotion prediction
    """
    start_time = time.time()
    
    # Check if file is in request
    if 'audio' not in request.files:
        return jsonify({'error': 'No audio file provided'}), 400
    
    file = request.files['audio']
    
    # Check if file is selected
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    # Check file type
    if not allowed_file(file.filename):
        return jsonify({'error': 'Invalid file type. Allowed types: wav, mp3, ogg, m4a'}), 400
    
    try:
        # Save file temporarily
        filename = secure_filename(file.filename or 'upload')
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Validate audio content
        if not validate_audio_content(filepath):
            try:
                if os.path.exists(filepath):
                    os.remove(filepath)
            except OSError:
                pass
            return jsonify({'error': 'Invalid audio content or corrupted file'}), 400
        
        # Extract features
        features = extract_features(filepath)
        
        if features is None:
            return jsonify({'error': 'Could not extract features from audio'}), 400
        
        # Predict emotion
        emotion, confidence = predict_emotion(features)
        
        # Calculate analysis time
        analysis_time = round(time.time() - start_time, 2)
        
        # Clean up temporary file
        try:
            if os.path.exists(filepath):
                os.remove(filepath)
        except OSError as e:
            logger.warning(f"Could not remove temporary file: {e}")
        
        # Return results
        return jsonify({
            'emotion': emotion,
            'confidence': confidence,
            'analysisTime': analysis_time
        })
        
    except Exception as e:
        print(f"Error processing audio: {e}")
        return jsonify({'error': 'Error processing audio file'}), 500


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None,
        'emotions': EMOTIONS
    })


@app.route('/api/model/info', methods=['GET'])
def model_info():
    """Get model information"""
    return jsonify({
        'dataset': 'RAVDESS',
        'model_type': 'Deep Learning',
        'input': 'Speech Audio',
        'output': EMOTIONS,
        'features': 'MFCC, Chroma, Mel-spectrogram'
    })


if __name__ == '__main__':
    load_emotion_model()
    app.run(debug=True, host='0.0.0.0', port=5000)