import face_recognition
import numpy as np
from PIL import Image


def encode_faces(image: np.ndarray, face_locations: list = None) -> list:
    # Increasing num_jitters from 1 to 2 for significantly better accuracy 
    # with a manageable speed trade-off.
    encodings = face_recognition.face_encodings(image, known_face_locations=face_locations, num_jitters=2)
    return encodings


def extract_embeddings_from_file(file_path: str) -> list:
    image = face_recognition.load_image_file(file_path)
    pil_image = Image.fromarray(image)
    max_dim = 800
    if max(pil_image.size) > max_dim:
        ratio = max_dim / max(pil_image.size)
        new_size = (int(pil_image.width * ratio), int(pil_image.height * ratio))
        pil_image = pil_image.resize(new_size, Image.Resampling.LANCZOS)
        image = np.array(pil_image)
    encodings = face_recognition.face_encodings(image, num_jitters=2)
    return [encoding.tolist() for encoding in encodings]
