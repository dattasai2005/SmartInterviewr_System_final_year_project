
import requests
import json
import logging
import os

# Configure Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def test_tts():
    url = "http://localhost:5000/speak"
    headers = {"Content-Type": "application/json"}
    data = {"text": "Hello! Welcome to your interview. I am looking forward to speaking with you today. Shall we begin?"}

    logger.info(f"Testing TTS endpoint: {url}")
    try:
        response = requests.post(url, headers=headers, json=data)
        if response.status_code == 200:
            logger.info("TTS request successful.")
            with open("test_output.mp3", "wb") as f:
                f.write(response.content)
            logger.info(f"Audio saved to test_output.mp3, size: {os.path.getsize('test_output.mp3')} bytes")
        else:
            logger.error(f"TTS request failed with status code: {response.status_code}")
            logger.error(f"Response: {response.text}")
    except Exception as e:
        logger.error(f"Failed to connect to TTS service: {e}")

if __name__ == "__main__":
    test_tts()
