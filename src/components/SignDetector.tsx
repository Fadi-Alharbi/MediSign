import React, { useEffect, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Hands, Results, Landmark } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import { io } from 'socket.io-client';

interface SignDetectorProps {
  onDetection: (data: { gesture: string; confidence: number; metrics?: any }) => void;
}

export const SignDetector: React.FC<SignDetectorProps> = ({ onDetection }) => {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const socketRef = useRef<any>(null);

  useEffect(() => {
    socketRef.current = io();
    socketRef.current.on('sign_detected', (data: any) => {
      onDetection(data);
    });
    return () => socketRef.current?.disconnect();
  }, [onDetection]);

  const processLandmarks = useCallback((multiHandLandmarks: Landmark[][]) => {
    if (!multiHandLandmarks || multiHandLandmarks.length === 0) {
      onDetection({ gesture: "في انتظار الحركة...", confidence: 0 });
      return;
    }
    socketRef.current?.emit('landmarks', multiHandLandmarks);
  }, [onDetection]);

  useEffect(() => {
    const hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    hands.onResults((results: Results) => {
      // Draw Logic
      if (!canvasRef.current || !webcamRef.current?.video) return;
      
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      if (results.multiHandLandmarks) {
        processLandmarks(results.multiHandLandmarks);

        for (const landmarks of results.multiHandLandmarks) {
          ctx.lineWidth = 3;
          const connections = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12],[0,13],[13,14],[14,15],[15,16],[0,17],[17,18],[18,19],[19,20],[5,9],[9,13],[13,17]];

          connections.forEach(([i, j]) => {
            if (!landmarks[i] || !landmarks[j]) return;
            ctx.beginPath();
            // Flip X coordinate for drawing because the webcam is mirrored
            ctx.moveTo((1 - landmarks[i].x) * canvas.width, landmarks[i].y * canvas.height);
            ctx.lineTo((1 - landmarks[j].x) * canvas.width, landmarks[j].y * canvas.height);
            ctx.strokeStyle = 'rgba(79, 209, 197, 0.8)';
            ctx.stroke();
          });

          for (let i = 0; i < landmarks.length; i++) {
            ctx.beginPath();
            // Flip X coordinate for drawing because the webcam is mirrored
            ctx.arc((1 - landmarks[i].x) * canvas.width, landmarks[i].y * canvas.height, i === 8 ? 8 : 4, 0, 2 * Math.PI);
            ctx.fillStyle = i === 8 ? '#ff4e00' : '#4fd1c5';
            ctx.fill();
          }
        }
      }
      ctx.restore();
    });

    handsRef.current = hands;

    if (webcamRef.current?.video) {
      const camera = new Camera(webcamRef.current.video, {
        onFrame: async () => {
          if (webcamRef.current?.video) {
            await hands.send({ image: webcamRef.current.video });
          }
        },
        width: 1280,
        height: 720,
      });
      camera.start();
    }

    return () => {
      hands.close();
    };
  }, [processLandmarks]);

  return (
    <div className="relative w-full h-full rounded-[32px] overflow-hidden bg-slate-900 border border-white/5">
      <Webcam
        ref={webcamRef}
        audio={false}
        mirrored
        className="absolute inset-0 w-full h-full object-cover opacity-60"
        videoConstraints={{ width: 1280, height: 720, facingMode: 'user' }}
        onUserMedia={() => {}}
        onUserMediaError={() => {}}
        screenshotFormat="image/webp"
        disablePictureInPicture={true}
        forceScreenshotSourceSize={false}
        imageSmoothing={true}
        screenshotQuality={0.92}
      />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" width={1280} height={720} />
      <div className="absolute top-8 right-8 text-white/40 text-[10px] font-mono uppercase tracking-[0.2em] select-none">
        LIVE_AI_STREAM :: INSTANT_LOGIC_ON
      </div>
    </div>
  );
};
