FROM python:3.11-slim

WORKDIR /app

# ffmpeg is required by faster-whisper/av for decoding webm/opus/wav/mp3 audio
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

ENV WHISPER_MODEL=base.en
ENV WHISPER_CACHE_DIR=/app/whisper_models
ENV WHISPER_DEVICE=cpu
ENV WHISPER_COMPUTE_TYPE=int8

EXPOSE 8005

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8005"]
