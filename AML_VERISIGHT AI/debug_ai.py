import os
import json
import face_recognition
import numpy as np
from PIL import Image
import time

def test_registration():
    print("--- Starting AI Registration Test ---")
    
    # Check if we have a test image
    # Assuming there might be some uploads already or we use a dummy
    test_img_path = "test_face.jpg"
    
    # Create a dummy image if not exists
    if not os.path.exists(test_img_path):
        print("Creating dummy test image...")
        img = Image.new('RGB', (640, 480), color = (73, 109, 137))
        img.save(test_img_path)
    
    start_time = time.time()
    try:
        print(f"Loading image from {test_img_path}...")
        image = face_recognition.load_image_file(test_img_path)
        
        print("Extracting face encodings (num_jitters=1)...")
        encodings = face_recognition.face_encodings(image, num_jitters=1)
        
        print(f"Test Success! Found {len(encodings)} faces.")
        print(f"Time taken: {time.time() - start_time:.2f} seconds")
        
    except Exception as e:
        print(f"FAILED: {e}")

if __name__ == "__main__":
    test_registration()
