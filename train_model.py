"""
VoxInsight - Model Training Script
Train a deep learning model on RAVDESS dataset for speech emotion recognition
"""

import os
import numpy as np
import librosa
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout, LSTM, Conv1D, MaxPooling1D, Flatten
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.utils import to_categorical
from sklearn.model_selection import train_test_split
import pickle
import json

# Configuration
RAVDESS_PATH = 'RAVDESS'  # Path to RAVDESS dataset
SAMPLE_RATE = 22050
DURATION = 3  # seconds
EMOTIONS = {
    '01': 'neutral',
    '02': 'calm',
    '03': 'happy',
    '04': 'sad',
    '05': 'angry',
    '06': 'fear',
    '07': 'disgust',
    '08': 'surprise'
}

# For this project, we'll focus on 4 emotions
TARGET_EMOTIONS = ['happy', 'angry', 'sad', 'fear']


def load_ravdess_data(data_path):
    """
    Load and preprocess RAVDESS dataset
    """
    features = []
    labels = []
    
    if not os.path.exists(data_path):
        print(f"Dataset path not found: {data_path}")
        print("Please download RAVDESS dataset and extract it to the RAVDESS folder")
        return None, None
    
    # Walk through all actor folders
    for actor_folder in os.listdir(data_path):
        actor_path = os.path.join(data_path, actor_folder)
        
        if not os.path.isdir(actor_path):
            continue
            
        for file in os.listdir(actor_path):
            if not file.endswith('.wav'):
                continue
                
            # Parse filename to get emotion
            # RAVDESS filename format: 03-01-01-01-01-01-XX.wav
            parts = file.split('-')
            if len(parts) < 3:
                continue
                
            emotion_code = parts[2]
            emotion = EMOTIONS.get(emotion_code)
            
            # Only process target emotions
            if emotion not in TARGET_EMOTIONS:
                continue
                
            file_path = os.path.join(actor_path, file)
            
            try:
                # Extract features
                feature = extract_features(file_path)
                if feature is not None:
                    features.append(feature)
                    labels.append(TARGET_EMOTIONS.index(emotion))
                    
            except Exception as e:
                print(f"Error processing {file}: {e}")
                continue
    
    if len(features) == 0:
        print("No audio files processed. Please check dataset path and format.")
        return None, None
    
    return np.array(features), np.array(labels)


def extract_features(file_path):
    """
    Extract audio features from file
    """
    try:
        # Load audio file
        y, sr = librosa.load(file_path, sr=SAMPLE_RATE, duration=DURATION, offset=0.5)
        
        # Pad or truncate to fixed length
        if len(y) < DURATION * SAMPLE_RATE:
            y = np.pad(y, (0, DURATION * SAMPLE_RATE - len(y)))
        else:
            y = y[:DURATION * SAMPLE_RATE]
        
        # Extract MFCC features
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
        
        return features
        
    except Exception as e:
        print(f"Error extracting features from {file_path}: {e}")
        return None


def build_model(input_shape, num_classes):
    """
    Build deep learning model for emotion recognition
    """
    model = Sequential([
        Dense(256, activation='relu', input_shape=(input_shape,)),
        Dropout(0.3),
        Dense(128, activation='relu'),
        Dropout(0.3),
        Dense(64, activation='relu'),
        Dropout(0.2),
        Dense(num_classes, activation='softmax')
    ])
    
    model.compile(
        optimizer=Adam(learning_rate=0.001),
        loss='categorical_crossentropy',
        metrics=['accuracy']
    )
    
    return model


def train_model():
    """
    Main training function
    """
    print("Loading RAVDESS dataset...")
    features, labels = load_ravdess_data(RAVDESS_PATH)
    
    if features is None or labels is None:
        print("Failed to load dataset. Exiting.")
        return
    
    print(f"Loaded {len(features)} samples")
    
    # Convert labels to categorical
    num_classes = len(TARGET_EMOTIONS)
    labels_categorical = to_categorical(labels, num_classes)
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        features, labels_categorical, 
        test_size=0.2, 
        random_state=42,
        stratify=labels
    )
    
    print(f"Training samples: {len(X_train)}")
    print(f"Testing samples: {len(X_test)}")
    
    # Build model
    input_shape = features.shape[1]
    model = build_model(input_shape, num_classes)
    
    print("\nModel architecture:")
    model.summary()
    
    # Train model
    print("\nTraining model...")
    history = model.fit(
        X_train, y_train,
        validation_data=(X_test, y_test),
        epochs=50,
        batch_size=32,
        verbose=1
    )
    
    # Evaluate model
    print("\nEvaluating model...")
    loss, accuracy = model.evaluate(X_test, y_test, verbose=0)
    print(f"Test accuracy: {accuracy:.4f}")
    
    # Save model
    model.save('emotion_model.h5')
    print("Model saved as 'emotion_model.h5'")
    
    # Save training history
    with open('training_history.json', 'w') as f:
        json.dump({
            'loss': [float(x) for x in history.history['loss']],
            'accuracy': [float(x) for x in history.history['accuracy']],
            'val_loss': [float(x) for x in history.history['val_loss']],
            'val_accuracy': [float(x) for x in history.history['val_accuracy']]
        }, f)
    
    # Save label encoder
    with open('labels.pkl', 'wb') as f:
        pickle.dump(TARGET_EMOTIONS, f)
    
    print("Training complete!")
    print(f"Model: emotion_model.h5")
    print(f"History: training_history.json")
    print(f"Labels: labels.pkl")


if __name__ == '__main__':
    print("VoxInsight Model Training")
    print("=" * 40)
    print(f"Target emotions: {TARGET_EMOTIONS}")
    print(f"Dataset path: {RAVDESS_PATH}")
    print()
    
    train_model()