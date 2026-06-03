from ai.face_detector import decode_base64_image, detect_faces
from ai.face_encoder import encode_faces
from ai.face_matcher import match_faces


def check_liveness(image) -> dict:
    """
    Placeholder for deepfake/liveness detection logic.
    Returns a dict with is_live flag and a reason string.
    In a real scenario, this would use a dedicated model to 
    detect spoofing (photos, videos, or AI-generated faces).
    """
    # For now, we assume all detections are live for demonstration
    return {"is_live": True, "reason": "liveness_ok"}


def process_frame(base64_image: str, known_data: list) -> tuple:
    """
    Returns a tuple of (results_list, image_width, image_height).
    results_list entries have: student_db_id, student_name, student_sid,
    confidence, bounding_box, is_live, liveness_reason, pipeline_stage
    """
    image = decode_base64_image(base64_image)
    if image is None:
        return [], 0, 0

    height, width = image.shape[0], image.shape[1]

    # Step 1: Frame-level liveness / deepfake check
    liveness = check_liveness(image)
    if not liveness["is_live"]:
        return [{"pipeline_stage": "deepfake_detected", "student_db_id": None,
                 "student_name": None, "student_sid": None, "confidence": 0.0,
                 "bounding_box": [0, 0, 0, 0], "is_live": False,
                 "liveness_reason": liveness["reason"]}], width, height

    # Step 2: Detect face locations
    face_locations = detect_faces(image, model="hog")

    if not face_locations:
        return [], width, height

    # Step 3: Encode detected faces
    face_encodings = encode_faces(image, face_locations)

    if not face_encodings:
        # Faces detected but could not encode (too blurry/occluded)
        results = [{
            "student_db_id": None, "student_name": None, "student_sid": None,
            "confidence": 0.0, "bounding_box": list(loc),
            "is_live": True, "liveness_reason": "liveness_ok",
            "pipeline_stage": "encoding_failed"
        } for loc in face_locations]
        return results, width, height

    # Step 4: Match encoded faces against known embeddings
    match_results = match_faces(face_encodings, known_data)

    results = []
    for match in match_results:
        idx = match["index"]
        bounding_box = list(face_locations[idx]) if idx < len(face_locations) else [0, 0, 0, 0]
        confidence = match["confidence"] or 0.0

        results.append({
            "student_db_id": match["student_db_id"],
            "student_name": match["student_name"],
            "student_sid": match["student_sid"],
            "confidence": confidence,
            "bounding_box": bounding_box,
            "is_live": True,
            "liveness_reason": "liveness_ok",
            "pipeline_stage": "matched" if match["student_db_id"] else "no_match"
        })

    return results, width, height
