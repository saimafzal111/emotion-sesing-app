import os
import tempfile
import warnings
import numpy as np
import librosa
import pickle
import re

# Explicitly add FFmpeg to the system path so pydub can find it
os.environ["PATH"] += os.pathsep + r"C:\Users\Saim\miniconda3\envs\emotion_clean\Library\bin"

from flask import Flask, request, jsonify
from flask_cors import CORS

from concurrent.futures import ThreadPoolExecutor
from pydub import AudioSegment

# Suppress noise
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
warnings.filterwarnings('ignore')

app = Flask(__name__)
CORS(app)
executor = ThreadPoolExecutor(max_workers=4)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, '..', 'models')

print("\n" + "="*60)
print("EMOTION SENSING AI - BACKEND ENGINE")
print("="*60)

# ---------------- TEXT MODEL ----------------
TEXT_MODEL_LOADED = False
try:
    from transformers import AutoTokenizer, AutoModelForSequenceClassification
    import torch
    import torch.nn.functional as F

    TEXT_MODEL_PATH = os.path.join(MODEL_DIR, 'text', 'emotion_distilbert_final')

    text_tokenizer = AutoTokenizer.from_pretrained(TEXT_MODEL_PATH)
    text_model = AutoModelForSequenceClassification.from_pretrained(TEXT_MODEL_PATH)
    text_model.eval()

    id2label = text_model.config.id2label
    TEXT_MODEL_LOADED = True

    print("[OK] Text Model loaded")

except Exception as e:
    print(f"[!] Text Model Error: {e}")
    text_model = None
    text_tokenizer = None

# ---------------- AUDIO MODEL ----------------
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


# ---------------- HELPERS ----------------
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


# ---------------- ROUTES ----------------

@app.route('/predict', methods=['POST'])
def predict_text():
    try:
        if text_model is None:
            return jsonify({'error': 'Text model not loaded'}), 500

        data = request.get_json()
        text = data.get('text', '')

        cleaned = preprocess_text(text)

        inputs = text_tokenizer(cleaned, return_tensors="pt", truncation=True, padding=True)

        with torch.no_grad():
            logits = text_model(**inputs).logits
            probs = F.softmax(logits, dim=-1)[0].tolist()

        idx = int(np.argmax(probs))
        raw_emotion = id2label[idx]

        top_indices = np.argsort(probs)[::-1][:3]
        top_3 = [
            {
                'emotion': id2label[i],
                'confidence': float(probs[i])
            }
            for i in top_indices
        ]

        return jsonify({
            'success': True,
            'emotion': raw_emotion,
            'confidence': float(probs[idx]),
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

        # STEP 1: Save uploaded file (DO NOT force WAV)
        with tempfile.NamedTemporaryFile(delete=False, suffix=".webm") as tmp_in:
            audio_file.save(tmp_in.name)
            input_path = tmp_in.name

        # STEP 2: Convert to WAV using FFmpeg (via pydub)
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp_out:
            output_path = tmp_out.name

        audio = AudioSegment.from_file(input_path)
        audio.export(output_path, format="wav")

        # STEP 3: Extract features
        features = extract_audio_features(output_path)
        features_scaled = audio_scaler.transform(features)

        # STEP 4: Predict
        proba = audio_model.predict_proba(features_scaled)[0]
        idx = int(np.argmax(proba))

        # STEP 5: Cleanup
        os.unlink(input_path)
        os.unlink(output_path)

        return jsonify({
            'success': True,
            'emotion': audio_label_encoder.classes_[idx],
            'confidence': float(proba[idx])
        })

    except Exception as e:
        print("\n[❌] AUDIO PREDICTION ERROR:")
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