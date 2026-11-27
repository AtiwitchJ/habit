// apps/web/src/components/IdentityVowModal.tsx
import React, { useRef, useState, useEffect } from 'react';
import type { JourneyNode } from '@habit/core/journey';

interface IdentityVowModalProps {
  node: JourneyNode;
  userFullName: string;
  onVowSigned: (signatureDataUri: string) => void;
  onDismiss: () => void;
}

export const IdentityVowModal: React.FC<IdentityVowModalProps> = ({
  node,
  userFullName,
  onVowSigned,
  onDismiss,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#d97706'; // Amber-600
  }, []);

  const getCoordinates = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const handleSeal = () => {
    const canvas = canvasRef.current;
    const dataUri = canvas ? canvas.toDataURL('image/png') : '';
    onVowSigned(dataUri);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '540px',
          backgroundColor: '#faf7f2',
          color: '#1c1917',
          borderRadius: '24px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid rgba(217, 119, 6, 0.3)',
          padding: '28px',
          fontFamily: 'serif',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        {/* Subtle Watermark Stamp */}
        <div
          style={{
            position: 'absolute',
            top: '16px',
            right: '24px',
            opacity: 0.12,
            fontSize: '4.5rem',
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          📜
        </div>

        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(120, 53, 15, 0.15)',
            paddingBottom: '12px',
            marginBottom: '16px',
            fontFamily: 'sans-serif',
          }}
        >
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#92400e',
            }}
          >
            สัจจะสัญญา • {node.epistolaryLetter.sender}
          </span>
          <button
            type="button"
            onClick={onDismiss}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.25rem',
              color: '#78716c',
              cursor: 'pointer',
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>

        {/* Letter Title */}
        <h3
          style={{
            fontSize: '1.4rem',
            fontWeight: 800,
            color: '#451a03',
            marginBottom: '14px',
            letterSpacing: '-0.01em',
          }}
        >
          {node.epistolaryLetter.title}
        </h3>

        {/* Markdown Body */}
        <div
          style={{
            fontSize: '0.92rem',
            lineHeight: 1.7,
            color: '#292524',
            marginBottom: '20px',
            whiteSpace: 'pre-line',
            backgroundColor: 'rgba(255, 255, 255, 0.6)',
            padding: '16px',
            borderRadius: '16px',
            border: '1px solid rgba(217, 119, 6, 0.15)',
          }}
        >
          {node.epistolaryLetter.markdownBody}
        </div>

        {/* Digital Signature Pad */}
        <div style={{ fontFamily: 'sans-serif', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#78350f' }}>
              เซ็นชื่อลงนามสัจจะสัญญากับตัวเอง (Digital Vow Signature)
            </label>
            {hasDrawn && (
              <button
                type="button"
                onClick={clearCanvas}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#b45309',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                ล้างลายเซ็น
              </button>
            )}
          </div>

          <div
            style={{
              border: '2px dashed rgba(217, 119, 6, 0.4)',
              borderRadius: '16px',
              backgroundColor: '#ffffff',
              overflow: 'hidden',
              cursor: 'crosshair',
            }}
          >
            <canvas
              ref={canvasRef}
              width={480}
              height={100}
              style={{ width: '100%', height: '100px', display: 'block', touchAction: 'none' }}
              onMouseDown={startDrawing}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onMouseMove={draw}
              onTouchStart={startDrawing}
              onTouchEnd={stopDrawing}
              onTouchMove={draw}
            />
          </div>
          <p style={{ fontSize: '0.75rem', color: '#78716c', marginTop: '6px', fontStyle: 'italic' }}>
            "ข้าพเจ้า, {userFullName || 'ผู้แสวงหาพลังชีวิต'}, ขอให้คำมั่นสัญญาที่จะปฏิบัติตามไมโครแฮบิตนี้ต่อเนื่อง 3 วัน"
          </p>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={handleSeal}
          disabled={!hasDrawn}
          style={{
            width: '100%',
            padding: '14px',
            borderRadius: '16px',
            fontFamily: 'sans-serif',
            fontWeight: 800,
            fontSize: '0.95rem',
            border: 'none',
            color: '#ffffff',
            background: hasDrawn
              ? 'linear-gradient(135deg, #d97706, #ea580c)'
              : 'rgba(0, 0, 0, 0.15)',
            cursor: hasDrawn ? 'pointer' : 'not-allowed',
            boxShadow: hasDrawn ? '0 10px 20px -5px rgba(234, 88, 12, 0.4)' : 'none',
            transition: 'all 0.2s ease',
          }}
        >
          {hasDrawn ? '📜 ผนึกคำสัจจะสัญญา & เริ่มต้นวันแรก ➔' : 'กรุณาเซ็นลายมือชื่อเพื่อยืนยันสัญญา'}
        </button>
      </div>
    </div>
  );
};
