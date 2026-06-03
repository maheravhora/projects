import time
import json
from app.models import Student

class EmbeddingCache:
    def __init__(self):
        self._cache = {}  # {class_id: {"data": [...], "timestamp": 12345}}
        self._ttl = 300  # 5 minutes

    async def get_class_embeddings(self, class_id: str):
        now = time.time()
        
        # Check if cache is valid
        if class_id in self._cache:
            if now - self._cache[class_id]["timestamp"] < self._ttl:
                return self._cache[class_id]["data"]

        # Cache miss or expired, fetch from DB
        students = await Student.find(Student.class_id == class_id).to_list()
        known_data = []
        for s in students:
            if s.embedding and s.embedding != "[]":
                try:
                    embs = json.loads(s.embedding)
                    for emb in embs:
                        known_data.append({
                            "student_db_id": str(s.id),
                            "student_name": s.name,
                            "student_sid": s.student_id,
                            "embedding": emb
                        })
                except Exception as e:
                    print(f"Error parsing embedding for student {s.id}: {e}")
        
        # Update cache
        self._cache[class_id] = {
            "data": known_data,
            "timestamp": now
        }
        return known_data

    def invalidate(self, class_id: str = None):
        if class_id:
            self._cache.pop(class_id, None)
        else:
            self._cache = {}

# Global instance
embedding_cache = EmbeddingCache()
