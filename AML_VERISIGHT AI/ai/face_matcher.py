import face_recognition
import numpy as np

# 0.6 is the default in face_recognition, 0.45-0.5 is stricter (better accuracy, fewer false positives)
MATCH_THRESHOLD = 0.55


def match_faces(detected_encodings: list, known_data: list) -> list:
    if not known_data or not detected_encodings:
        return [{"student_db_id": None, "student_name": None, "student_sid": None, "confidence": None, "index": i}
                for i in range(len(detected_encodings))]

    known_embeddings = [np.array(d["embedding"]) for d in known_data]
    results = []
    matched_students = set()

    for i, detected_enc in enumerate(detected_encodings):
        distances = face_recognition.face_distance(known_embeddings, detected_enc)
        min_idx = np.argmin(distances)
        min_distance = distances[min_idx]

        confidence = round((1 - min_distance) * 100, 1)
        if min_distance < MATCH_THRESHOLD:
            student_data = known_data[min_idx]
            student_db_id = student_data["student_db_id"]
            if student_db_id not in matched_students:
                results.append({"student_db_id": student_db_id, "student_name": student_data["student_name"],
                                "student_sid": student_data["student_sid"], "confidence": confidence, "index": i})
                matched_students.add(student_db_id)
            else:
                # Already matched this student in this frame, mark second detection as unknown
                results.append({"student_db_id": None, "student_name": None, "student_sid": None, "confidence": confidence, "index": i})
        else:
            # Not a strong enough match
            results.append({"student_db_id": None, "student_name": None, "student_sid": None, "confidence": confidence, "index": i})

    return results
