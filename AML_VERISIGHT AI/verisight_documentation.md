# Verisight AI - Core System Architecture & Backend Documentation

## 1. Project Purpose & Benefits

**Purpose:** 
Verisight AI is a modern, AI-powered attendance management system. It replaces traditional, manual roll calls with an automated facial recognition pipeline, significantly streamlining attendance tracking for educational institutions.

**Benefits:**
- **Efficiency:** Drastically reduces the time required to mark attendance during classes, returning valuable teaching time to faculty.
- **Accuracy & Security:** Minimizes human error and prevents proxy attendance through precise facial recognition and integrated liveness detection concepts.
- **Centralized Management:** Provides a robust administrative framework to manage students, classes, and users (faculty) in one centralized location.
- **Actionable Insights:** Offers detailed analytics, attendance trends, monthly reports, and CSV exports for administrative oversight.

## 2. High-Level Architecture Overview

The system is designed as a decoupled, stateless REST API architecture that processes heavy computer vision workloads:

1. **Client Layer:** Any HTTP client capable of capturing images and sending them via JSON payloads with JWT Bearer tokens.
2. **Gateway / Application Layer (FastAPI):** A high-performance, asynchronous Python framework that handles routing, request validation (Pydantic), JWT authentication, and core business logic.
3. **AI Processing Layer (`ai/` module):** A dedicated, synchronous pipeline utilizing C++ backed libraries (OpenCV, dlib via `face_recognition`) for heavy image processing, bounding box detection, and mathematical vector generation.
4. **Data Access Layer (Beanie ODM):** An asynchronous Object-Document Mapper that bridges the Python Pydantic models with the NoSQL database.
5. **Database Layer (MongoDB):** A NoSQL document store chosen for its fast write-throughput (essential for logging hundreds of attendance events simultaneously) and flexibility in storing unstructured arrays (facial embeddings).

## 3. Database Architecture (MongoDB & Beanie ODM)

The database schema is highly normalized for a NoSQL setup, relying on explicit `_id` references to maintain relationships while optimizing for query speed.

### Core Collections (`app/models.py`)

**1. `users` Collection**
*   **Purpose:** Manages authentication, authorization, and RBAC (Role-Based Access Control).
*   **Schema:** 
    *   `username` (String, Unique Index)
    *   `email` (String, Unique Index)
    *   `password_hash` (String - Bcrypt hashed)
    *   `role` (String - "admin" or "user")
    *   `class_ids` (List of Strings - A critical array that dictates exactly which classes a "user" (faculty) is authorized to view and manage.)

**2. `classes` Collection**
*   **Purpose:** Represents an academic course or section. It acts as a grouping mechanism to restrict the AI search space.
*   **Schema:**
    *   `name`, `section`, `year` (Strings)
    *   `start_time` (String, e.g., "09:00")
    *   `late_threshold` (Integer, minutes)
*   **Business Logic:** The `start_time` and `late_threshold` are dynamically fetched during a face recognition event to determine if a matched student should be marked "present" or "late".

**3. `students` Collection**
*   **Purpose:** Stores student metadata and their critical biometric signatures.
*   **Schema:**
    *   `name`, `student_id` (String, Unique Index representing the school's SID)
    *   `class_id` (String - Foreign key grouping them to a class)
    *   `embedding` (Stringified JSON array of 128 floating-point numbers)
    *   `photo_url` (String)

**4. `attendance` Collection**
*   **Purpose:** The central ledger for all attendance events. Designed for high write-throughput and time-series style querying.
*   **Schema:**
    *   `student_id`, `class_id` (Strings)
    *   `date` (String, YYYY-MM-DD, Indexed for fast daily querying)
    *   `timestamp` (Exact datetime)
    *   `status` (String - "present", "late", "absent")
    *   `confidence` (Float - AI match percentage)
    *   `marked_by` (String - `user_id` of the faculty who captured the image)
    *   `edit_reason` (String - populated only if attendance is manually overridden)

**5. `class_requests` Collection**
*   **Purpose:** Manages the workflow of faculty requesting access to specific classes.
*   **Schema:** `user_id`, `class_id`, `status` ("pending", "approved"), `requested_at`.

## 4. Backend Service Workflows (FastAPI)

### Authentication Flow (`auth.py` & `auth_router.py`)
*   Uses OAuth2 with Password Bearer.
*   Passwords are encrypted using `passlib` (Bcrypt).
*   On successful login, the API issues a JWT containing the user's `id`, `role`, and approved `class_ids`.
*   **Protection:** Endpoints are secured using dependency injection (`get_current_user`, `require_admin`, `require_approved_class`), ensuring users cannot access or process images for classes they do not own.

### Student Registration Flow (`student_router.py`)
When an Admin registers a new student:
1. The API receives the student details and a photo file.
2. The image is saved locally to `.uploads/`.
3. The AI pipeline is triggered to `encode_faces()`. If exactly one face is found, the 128-dimensional embedding is extracted.
4. The student record is saved to the `students` collection along with the embedding. (If no face or multiple faces are found, the API rejects the registration).

### Live Attendance API Flow (`attendance_router.py -> /recognize`)
1. **Validation:** Checks if the requesting user is authorized for the provided `class_id`.
2. **Caching:** Fetches the embeddings for all students in that `class_id` from the in-memory `embedding_cache.py`. This prevents hundreds of database reads per frame.
3. **Processing:** Passes the Base64 image and cached embeddings to `ai.pipeline.process_frame()`.
4. **Business Rules:** Calculates the `late_cutoff` time based on the `classes` collection.
5. **Database Write:** Iterates through successfully matched faces, checks if they already have an attendance record for `today`, and if not, inserts a new `attendance` document with the calculated status.

## 5. AI Pipeline Integration (`ai/`)

The facial recognition logic is heavily decoupled from the web framework to maintain clean architecture.

*   **`face_detector.py`**: Uses HOG (Histogram of Oriented Gradients) models to rapidly locate bounding boxes for all faces within an incoming image matrix.
*   **`face_encoder.py`**: Generates a 128-dimensional numerical encoding representing the unique structural features of a detected face.
*   **`face_matcher.py`**: Uses Euclidean distance calculation to compare newly generated encodings against the known embeddings of students. A tolerance threshold (usually 0.6) determines if the vectors represent the same person.
*   **`pipeline.py`**: The orchestrator function. It decodes base64 images into NumPy arrays, chains the detection, encoding, and matching steps, and formats the output dictionary for the API router. It also includes scaffolding for liveness detection to prevent spoofing via 2D photos or screens.
