import sys
import json
import numpy as np
import time

def calculate_distance(p1, p2):
    return np.sqrt((p1['x'] - p2['x'])**2 + (p1['y'] - p2['y'])**2 + (p1['z'] - p2['z'])**2)

class SignEngine:
    def __init__(self):
        self.history = []
        self.buffer_size = 10
        self.squeeze_count = 0
        self.last_state = "relaxed" # relaxed or squeezed
        self.state_timestamps = []

    def process(self, multi_hand_landmarks):
        if not multi_hand_landmarks or len(multi_hand_landmarks) == 0:
            return {"gesture": "في انتظار الحركة...", "confidence": 0, "metrics": {}}

        hands = multi_hand_landmarks
        detected = "None"
        confidence = 0.0
        metrics = {}

        def is_like_gesture(h):
            w = h[0]
            thumbTip = h[4]
            dT = calculate_distance(thumbTip, w)
            dFingers = [calculate_distance(h[i], w) for i in [8, 12, 16, 20]]
            maxFingerDist = max(dFingers) if dFingers else 0
            isThumbUp = thumbTip['y'] < h[2]['y']
            return isThumbUp and dT > maxFingerDist * 1.5 and maxFingerDist < 0.15

        primary_hand = hands[0]
        wrist = primary_hand[0]
        tip_dists = [calculate_distance(primary_hand[i], wrist) for i in [8, 12, 16, 20]]
        
        squeezed_count = sum(1 for d in tip_dists if d < 0.14)
        relaxed_count = sum(1 for d in tip_dists if d > 0.18)

        is_squeezing_state = squeezed_count >= 3
        is_relaxing_state = relaxed_count >= 3
        is_like = is_like_gesture(primary_hand)

        def is_palm_facing_up(h):
            # Calculate hand normal vector using Wrist (0), Index MCP (5), Pinky MCP (17)
            p0 = np.array([h[0]['x'], h[0]['y'], h[0]['z']])
            p5 = np.array([h[5]['x'], h[5]['y'], h[5]['z']])
            p17 = np.array([h[17]['x'], h[17]['y'], h[17]['z']])
            v1 = p5 - p0
            v2 = p17 - p0
            normal = np.cross(v1, v2)
            norm_mag = np.linalg.norm(normal)
            if norm_mag == 0: return False
            normal = normal / norm_mag
            # If palm is facing ceiling, the Y component of the normal should be strongly dominant
            # compared to the Z component (which would be dominant if facing the screen).
            return abs(normal[1]) > abs(normal[2])

        is_palm_up = is_palm_facing_up(primary_hand)

        current_time = time.time()

        if is_like:
            self.state_timestamps = []
        else:
            # Only record squeeze/relax if the palm is facing up!
            if is_palm_up:
                if is_squeezing_state and self.last_state == "relaxed":
                    self.last_state = "squeezed"
                    self.state_timestamps.append(current_time)
                elif is_relaxing_state and self.last_state == "squeezed":
                    self.last_state = "relaxed"
                    self.state_timestamps.append(current_time)
            else:
                # If palm is facing the screen, don't trigger Pain, reset timestamps to be safe
                self.state_timestamps = []
                
        self.state_timestamps = [t for t in self.state_timestamps if current_time - t < 3.0]

        if not is_like and len(self.state_timestamps) >= 2:
            detected = "ألم (Pain)"
            confidence = 0.95
            metrics["intensity"] = len(self.state_timestamps)
        elif is_like:
            detected = "إشارة إعجاب (Like)"
            confidence = 0.99

        # --- HOSPITAL LOGIC (مستشفى) ---
        if len(hands) >= 2:
            h1 = hands[0]
            h2 = hands[1]
            
            def check_hospital_fuzzy(hA, hB):
                dA = calculate_distance(hA[8], hA[0])
                dB = calculate_distance(hA[12], hA[0])
                dThumbA = calculate_distance(hA[4], hA[0])
                is_pointing = dA > 0.18 and dB < 0.14 and dThumbA < 0.15
                if is_pointing:
                    min_dist = min([calculate_distance(hA[8], p) for p in hB])
                    if min_dist < 0.30:
                        return True, min_dist
                return False, 0

            ok1, dist1 = check_hospital_fuzzy(h1, h2)
            ok2, dist2 = check_hospital_fuzzy(h2, h1)

            if ok1 or ok2:
                detected = "مستشفى (Hospital)"
                confidence = 0.96
                metrics["contact_dist"] = round(dist1 if ok1 else dist2, 3)



        # Smoothing Result (Fast smoothing buffer size = 5)
        self.history.append(detected)
        if len(self.history) > 5:
            self.history.pop(0)
            
        final_gesture = max(set(self.history), key=self.history.count)
        
        # Override confidence for smoothed result
        final_conf = confidence if final_gesture == detected else 0.4
        if final_gesture == "None":
            final_gesture = "في انتظار الحركة..."
            
        return {
            "gesture": final_gesture,
            "confidence": final_conf,
            "metrics": metrics
        }


engine = SignEngine()

def run_loop():
    for line in sys.stdin:
        try:
            data = json.loads(line)
            result = engine.process(data)
            print(json.dumps(result))
            sys.stdout.flush()
        except Exception as e:
            # Silence errors in stdout to not break JSON parsing on node side
            pass

if __name__ == "__main__":
    run_loop()
