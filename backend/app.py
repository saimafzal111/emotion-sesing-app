import os
import tempfile
import warnings
import numpy as np
import librosa
import pickle
import re

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
os.environ["PATH"] += os.pathsep + BASE_DIR

from flask import Flask, request, jsonify
from flask_cors import CORS

from concurrent.futures import ThreadPoolExecutor
from pydub import AudioSegment

AudioSegment.converter = os.path.join(BASE_DIR, "ffmpeg.exe")
AudioSegment.ffmpeg = os.path.join(BASE_DIR, "ffmpeg.exe")
AudioSegment.ffprobe = os.path.join(BASE_DIR, "ffprobe.exe")

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
warnings.filterwarnings('ignore')

app = Flask(__name__)
CORS(app)
executor = ThreadPoolExecutor(max_workers=4)

EMOTION_METADATA = {
    "happiness": {"intensity": "Vibrant", "insight": "Great vibes! Your positivity is contagious."},
    "happy": {"intensity": "Vibrant", "insight": "Great vibes! Your positivity is contagious."},
    "sadness": {"intensity": "Subtle", "insight": "It's okay to feel this way. Take some time for yourself."},
    "sad": {"intensity": "Subtle", "insight": "It's okay to feel this way. Take some time for yourself."},
    "anger": {"intensity": "Strong", "insight": "Take a deep breath. Try to find a calm moment."},
    "angry": {"intensity": "Strong", "insight": "Take a deep breath. Try to find a calm moment."},
    "fear": {"intensity": "Noticeable", "insight": "Take it slow. You're safe and in control."},
    "fearful": {"intensity": "Noticeable", "insight": "Take it slow. You're safe and in control."},
    "surprise": {"intensity": "Dynamic", "insight": "Expect the unexpected! What a moment."},
    "surprised": {"intensity": "Dynamic", "insight": "Expect the unexpected! What a moment."},
    "disgust": {"intensity": "Moderate", "insight": "Focus on something pleasant to reset your mood."},
    "disgusted": {"intensity": "Moderate", "insight": "Focus on something pleasant to reset your mood."},
    "neutral": {"intensity": "Calm", "insight": "Balanced and steady. A peaceful state of mind."},
}

def get_intensity(confidence):
    if confidence > 0.50: return "Strong"
    if confidence > 0.30: return "Moderate"
    return "Light"

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, '..', 'models')

print("\n" + "="*60)
print("EMOTION SENSING AI - BACKEND ENGINE")
print("="*60)

# text model 
TEXT_MODEL_LOADED = False
text_model = None
text_tokenizer = None
fallback_model = None
fallback_vectorizer = None

try:
    print("Attempting to load DistilBERT model...")
    from transformers import AutoTokenizer, AutoModelForSequenceClassification
    import torch
    import torch.nn.functional as F

    TEXT_MODEL_PATH = os.path.join(MODEL_DIR, 'text', 'emotion_distilbert_final')

    text_tokenizer = AutoTokenizer.from_pretrained(TEXT_MODEL_PATH)
    text_model = AutoModelForSequenceClassification.from_pretrained(TEXT_MODEL_PATH)
    text_model.eval()

    id2label = text_model.config.id2label
    TEXT_MODEL_LOADED = True
    print("[OK] Text Model (DistilBERT) loaded")

except Exception as e:
    print(f"[!] DistilBERT Load Error: {e}")
    print("Falling back to PKL model (scikit-learn)...")
    
    try:
        with open(os.path.join(MODEL_DIR, 'text', 'text_emotion_model.pkl'), 'rb') as f:
            fallback_model = pickle.load(f)
        with open(os.path.join(MODEL_DIR, 'text', 'text_tfidf_vectorizer.pkl'), 'rb') as f:
            fallback_vectorizer = pickle.load(f)
        
        TEXT_MODEL_LOADED = True
        print("[OK] Fallback Text Model (PKL) loaded")
    except Exception as fe:
        print(f"[!] Fatal: Could not load any text model. {fe}")

# audio model
AUDIO_LOADED = False
try:
    with open(os.path.join(MODEL_DIR, 'audio', 'audio_emotion_model.pkl'), 'rb') as f:
        audio_model = pickle.load(f)

    with open(os.path.join(MODEL_DIR, 'audio', 'audio_label_encoder.pkl'), 'rb') as f:
        audio_label_encoder = pickle.load(f)

    with open(os.path.join(MODEL_DIR, 'audio', 'audio_scaler.pkl'), 'rb') as f:
        audio_scaler = pickle.load(f)

    AUDIO_LOADED = True
    print("[OK] Audio Model loaded")

except Exception as e:
    print(f"[!] Audio Model Error: {e}")
    audio_model = None


def preprocess_text(text):
    text = str(text).lower()
    text = re.sub(r'[^a-zA-Z\s]', '', text)
    return text.strip()


def extract_audio_features(file_path):
    audio, sr = librosa.load(file_path, duration=2.5, sr=22050)

    mfcc = np.mean(librosa.feature.mfcc(y=audio, sr=sr, n_mfcc=40), axis=1)
    chroma = np.mean(librosa.feature.chroma_stft(y=audio, sr=sr), axis=1)
    mel = np.mean(librosa.feature.melspectrogram(y=audio, sr=sr, n_mels=48), axis=1)
    zcr = np.mean(librosa.feature.zero_crossing_rate(audio))
    rms = np.mean(librosa.feature.rms(y=audio))

    return np.concatenate([mfcc, chroma, mel, [zcr], [rms]]).reshape(1, -1)


# routes

@app.route('/predict', methods=['POST'])
def predict_text():
    try:
        if not TEXT_MODEL_LOADED:
            return jsonify({'error': 'No text model available'}), 500

        data = request.get_json()
        text = data.get('text', '')
        if not text:
            return jsonify({'error': 'No text provided'}), 400

        cleaned = preprocess_text(text)

        if text_model is not None:
            import torch
            import torch.nn.functional as F
            inputs = text_tokenizer(cleaned, return_tensors="pt", truncation=True, padding=True)
            with torch.no_grad():
                logits = text_model(**inputs).logits
                probs = F.softmax(logits, dim=-1)[0].tolist()

            idx = int(np.argmax(probs))
            raw_emotion = id2label[idx]
            confidence = float(probs[idx])
            
            top_indices = np.argsort(probs)[::-1][:3]
            top_3 = [
                {'emotion': id2label[i], 'confidence': float(probs[i])}
                for i in top_indices
            ]
        
        elif fallback_model is not None:
            X_tfidf = fallback_vectorizer.transform([cleaned])
            raw_emotion = fallback_model.predict(X_tfidf)[0]
            
            dec_func = fallback_model.decision_function(X_tfidf)[0]
            exp_scores = np.exp(dec_func - np.max(dec_func))
            probs = exp_scores / exp_scores.sum()
            
            idx = list(fallback_model.classes_).index(raw_emotion)
            confidence = float(probs[idx])
            
            top_indices = np.argsort(probs)[::-1][:3]
            top_3 = [
                {'emotion': fallback_model.classes_[i], 'confidence': float(probs[i])}
                for i in top_indices
            ]
        
        else:
            return jsonify({'error': 'Text model components missing'}), 500

        meta = EMOTION_METADATA.get(raw_emotion.lower(), {"intensity": "Stable", "insight": "Analyzing your mood..."})
        
        calculated_intensity = get_intensity(confidence)

        return jsonify({
            'success': True,
            'emotion': raw_emotion.capitalize(),
            'intensity': calculated_intensity if calculated_intensity != "Moderate" else meta["intensity"],
            'insight': meta["insight"],
            'top_3': top_3
        })

    except Exception as e:
        print(e)
        return jsonify({'error': str(e)}), 500


@app.route('/predict_audio', methods=['POST'])
def predict_audio():
    try:
        if audio_model is None:
            return jsonify({'error': 'Audio model not loaded'}), 500

        audio_file = request.files['audio']

        print("\n===== AUDIO DEBUG =====")
        print("Filename:", audio_file.filename)
        print("Content-Type:", audio_file.content_type)

        # save uploaded file 
        with tempfile.NamedTemporaryFile(delete=False, suffix=".webm") as tmp_in:
            audio_file.save(tmp_in.name)
            input_path = tmp_in.name

        # convert to wav using FFmpeg 
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp_out:
            output_path = tmp_out.name

        audio = AudioSegment.from_file(input_path)
        audio.export(output_path, format="wav")

        # extract features
        features = extract_audio_features(output_path)
        features_scaled = audio_scaler.transform(features)

        # predict
        proba = audio_model.predict_proba(features_scaled)[0]
        idx = int(np.argmax(proba))

        # cleanup
        os.unlink(input_path)
        os.unlink(output_path)

        # result processing
        emotion = audio_label_encoder.classes_[idx]
        confidence = float(proba[idx])

        # map to human-friendly output
        meta = EMOTION_METADATA.get(emotion.lower(), {"intensity": "Stable", "insight": "Analyzing your voice..."})
        calculated_intensity = get_intensity(confidence)

        return jsonify({
            'success': True,
            'emotion': emotion.capitalize(),
            'intensity': calculated_intensity if calculated_intensity != "Moderate" else meta["intensity"],
            'insight': meta["insight"]
        })

    except Exception as e:
        print("\n AUDIO PREDICTION ERROR:")
        import traceback
        traceback.print_exc()

        return jsonify({'error': str(e)}), 500


@app.route('/health')
def health():
    return jsonify({
        'status': 'online',
        'text_model': TEXT_MODEL_LOADED,
        'audio_model': AUDIO_LOADED
    })


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)