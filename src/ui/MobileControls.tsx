import { useRef, useState } from 'react';
import { useGameStore } from '../state/useGameStore';

export function MobileControls() {
  const phase = useGameStore((s) => s.phase);
  const isTouchDevice = useGameStore((s) => s.isTouchDevice);
  const nearbyInteraction = useGameStore((s) => s.nearbyInteraction);
  const setMobileMoveInput = useGameStore((s) => s.setMobileMoveInput);
  const addMobileLookDelta = useGameStore((s) => s.addMobileLookDelta);
  const queueMobileJump = useGameStore((s) => s.queueMobileJump);
  const queueMobileInteract = useGameStore((s) => s.queueMobileInteract);

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const lookPrevRef = useRef<{ x: number; y: number } | null>(null);

  if (!isTouchDevice || phase !== 'playing') return null;

  const maxRadius = 42;

  return (
    <div className="mobile-controls-layer">
      {/* Left Virtual Movement Joystick */}
      <div
        className="mobile-joystick-zone"
        onTouchStart={(e) => {
          const touch = e.changedTouches[0];
          const rect = e.currentTarget.getBoundingClientRect();
          joyOriginRef.current = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          };
          const dx = touch.clientX - joyOriginRef.current.x;
          const dy = touch.clientY - joyOriginRef.current.y;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(maxRadius, dist);
          const angle = Math.atan2(dy, dx);
          const kx = Math.cos(angle) * clamped;
          const ky = Math.sin(angle) * clamped;
          setKnobOffset({ x: kx, y: ky });
          setMobileMoveInput(kx / maxRadius, -ky / maxRadius);
        }}
        onTouchMove={(e) => {
          if (!joyOriginRef.current) return;
          const touch = e.changedTouches[0];
          const dx = touch.clientX - joyOriginRef.current.x;
          const dy = touch.clientY - joyOriginRef.current.y;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(maxRadius, dist);
          const angle = Math.atan2(dy, dx);
          const kx = Math.cos(angle) * clamped;
          const ky = Math.sin(angle) * clamped;
          setKnobOffset({ x: kx, y: ky });
          setMobileMoveInput(kx / maxRadius, -ky / maxRadius);
        }}
        onTouchEnd={() => {
          joyOriginRef.current = null;
          setKnobOffset({ x: 0, y: 0 });
          setMobileMoveInput(0, 0);
        }}
      >
        <div
          className="mobile-joystick-knob"
          style={{
            transform: `translate(calc(-50% + ${knobOffset.x}px), calc(-50% + ${knobOffset.y}px))`,
          }}
        />
      </div>

      {/* Right Touch Camera Orbit Pad */}
      <div
        className="mobile-look-zone"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          lookPrevRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          if (!lookPrevRef.current) return;
          const t = e.changedTouches[0];
          addMobileLookDelta(t.clientX - lookPrevRef.current.x, t.clientY - lookPrevRef.current.y);
          lookPrevRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={() => {
          lookPrevRef.current = null;
        }}
      />

      {/* Action Buttons */}
      <div className="mobile-actions">
        {nearbyInteraction && (
          <button
            className="mobile-action-btn"
            style={{ background: 'rgba(186, 128, 36, 0.88)' }}
            onClick={queueMobileInteract}
          >
            OPEN
          </button>
        )}
        <button className="mobile-action-btn" onClick={queueMobileJump}>
          JUMP
        </button>
      </div>
    </div>
  );
}
