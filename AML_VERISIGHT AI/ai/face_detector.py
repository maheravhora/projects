import face_recognition
import numpy as np
from PIL import Image
import io
import base64


def decode_base64_image(base64_string: str) -> np.ndarray:
    if not base64_string or not isinstance(base64_string, str):
        return None
        
    try:
        if "," in base64_string:
            base64_string = base64_string.split(",", 1)[1]
        
        image_data = base64.b64decode(base64_string)
        image = Image.open(io.BytesIO(image_data)).convert("RGB")
        
        max_width = 640
        if image.width > max_width:
            ratio = max_width / image.width
            new_size = (max_width, int(image.height * ratio))
            image = image.resize(new_size, Image.Resampling.LANCZOS)
        return np.array(image)
    except Exception as e:
        print(f"FAILED TO DECODE IMAGE. PREFIX: {base64_string[:50]}...")
        print(f"ERROR: {e}")
        return None


def detect_faces(image: np.ndarray, model: str = "hog") -> list:
    # Upsampling once helps detect smaller/further faces
    face_locations = face_recognition.face_locations(image, number_of_times_to_upsample=1, model=model)
    return face_locations
