from fastapi import FastAPI, File, UploadFile, Form, HTTPException  # ✅ ADD Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import cv2
import mediapipe as mp
import numpy as np
from typing import List, Dict
import io
from PIL import Image

app = FastAPI(title="Pose Detection API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

mp_pose = mp.solutions.pose
pose = mp_pose.Pose(
    static_image_mode=True,
    model_complexity=2,
    enable_segmentation=False,
    min_detection_confidence=0.5
)

def process_image(image_bytes: bytes) -> np.ndarray:
    """Convert uploaded image bytes to OpenCV format"""
    image = Image.open(io.BytesIO(image_bytes))
    image = image.convert('RGB')
    return cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)

def extract_keypoints(results, image_shape) -> List[Dict]:
    """Extract normalized keypoints from MediaPipe results"""
    if not results.pose_landmarks:
        return []

    height, width = image_shape[:2]
    keypoints = []

    for idx, landmark in enumerate(results.pose_landmarks.landmark):
        keypoints.append({
            "index": idx,
            "x": landmark.x,
            "y": landmark.y,
            "z": landmark.z,
            "visibility": landmark.visibility
        })

    return keypoints

def validate_pose(keypoints: List[Dict]):
    if len(keypoints) < 33:
        return False, "Pose not detected. Ensure full body is visible."

    required = [0, 11, 12, 23, 24, 27, 28]
    for idx in required:
        if keypoints[idx]["visibility"] < 0.4:
            return False, "Some body parts not clearly visible. Stand straight with full body in frame."

    if keypoints[0]["y"] >= (keypoints[11]["y"] + keypoints[12]["y"]) / 2:
        return False, "Head should be above the shoulders."

    if keypoints[27]["y"] < keypoints[23]["y"] or keypoints[28]["y"] < keypoints[24]["y"]:
        return False, "Legs not visible properly. Ensure feet are also in the frame."

    top = keypoints[0]["y"]
    bottom = (keypoints[27]["y"] + keypoints[28]["y"]) / 2
    height = bottom - top

    if height < 0.45:
        return False, "Body appears too small. Move closer or zoom in."

    return True, "Valid pose detected."

def calculate_measurements(keypoints: List[Dict], height_cm: float = 165.0) -> Dict[str, float]:
    """Calculate body measurements from keypoints"""
    try:
        print("="*60)
        print("CALCULATING MEASUREMENTS:")
        print(f"Height parameter received: {height_cm} cm")
        print(f"Height type: {type(height_cm)}")
        print("="*60)
        
        left_shoulder, right_shoulder = keypoints[11], keypoints[12]
        left_hip, right_hip = keypoints[23], keypoints[24]
        left_wrist, right_wrist = keypoints[15], keypoints[16]
        left_ankle, right_ankle = keypoints[27], keypoints[28]
        nose = keypoints[0]

        def distance(p1, p2):
            return np.sqrt((p2['x'] - p1['x'])**2 + (p2['y'] - p1['y'])**2)

        shoulder_width = distance(left_shoulder, right_shoulder)
        hip_width = distance(left_hip, right_hip)
        torso_height = distance(
            {'x': (left_shoulder['x'] + right_shoulder['x']) / 2, 'y': (left_shoulder['y'] + right_shoulder['y']) / 2},
            {'x': (left_hip['x'] + right_hip['x']) / 2, 'y': (left_hip['y'] + right_hip['y']) / 2}
        )
        arm_length = distance(right_shoulder, right_wrist)
        leg_length = distance(right_hip, right_ankle)
        body_height = distance(nose, {'x': (left_ankle['x'] + right_ankle['x']) / 2, 'y': (left_ankle['y'] + right_ankle['y']) / 2})

        scale_factor = height_cm / body_height if body_height > 0 else (165 / body_height)
        
        print(f"Body height in normalized units: {body_height:.4f}")
        print(f"Scale factor: {scale_factor:.4f} cm per normalized unit")
        print(f"Shoulder width (normalized): {shoulder_width:.4f}")
        print(f"Shoulder width (cm): {shoulder_width * scale_factor:.2f}")

        measurements = {
            "chest": round(shoulder_width * scale_factor * 2.2),
            "waist": round(shoulder_width * scale_factor * 1.7),
            "hips": round(hip_width * scale_factor * 2.1),
            "shoulderWidth": round(shoulder_width * scale_factor),
            "armLength": round(arm_length * scale_factor * 0.95),
            "legLength": round(leg_length * scale_factor),
            "height": round(height_cm),
            "neckCircumference": round(shoulder_width * scale_factor * 0.4),
            "bicepCircumference": round(shoulder_width * scale_factor * 0.35),
            "thighCircumference": round(hip_width * scale_factor * 0.6)
        }

        print(f"Final measurements: {measurements}")
        print("="*60)
        
        return measurements
    except Exception as e:
        print(f"ERROR in calculate_measurements: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Measurement calculation failed: {str(e)}")

@app.get("/")
async def root():
    return {"message": "Pose Detection API is running", "version": "1.0"}

@app.post("/detect_pose/")
async def detect_pose(
    file: UploadFile = File(...),
    height_cm: float = Form(165.0)  
):
    print("\n" + "="*60)
    print("NEW REQUEST RECEIVED:")
    print(f"File: {file.filename}")
    print(f"Content Type: {file.content_type}")
    print(f"Height received: {height_cm} cm")
    print(f"Height type: {type(height_cm)}")
    print("="*60)
    
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")

    try:
        image_bytes = await file.read()
        print(f"Image size: {len(image_bytes)} bytes")
        
        image = process_image(image_bytes)
        print(f"Image shape: {image.shape}")
        
        results = pose.process(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
        keypoints = extract_keypoints(results, image.shape)
        print(f"Keypoints extracted: {len(keypoints)}")

        if not keypoints:
            raise HTTPException(status_code=400, detail="No pose detected. Upload a full-body image.")

        is_valid, error_message = validate_pose(keypoints)
        if not is_valid:
            print(f"Pose validation failed: {error_message}")
            raise HTTPException(status_code=400, detail=error_message)

        print("Pose validated successfully")
        
        measurements = calculate_measurements(keypoints, height_cm)

        response = {
            "success": True,
            "keypoints": keypoints,
            "measurements": measurements,
            "height_used": height_cm,  
            "quality_score": 85.0, 
            "message": "Pose detected successfully"
        }
        
        print(f"Returning success response with height: {height_cm}")
        print("="*60 + "\n")
        
        return JSONResponse(response)

    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR: {str(e)}")
        print("="*60 + "\n")
        raise HTTPException(status_code=500, detail=f"Error processing image: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0  ", port=8000)