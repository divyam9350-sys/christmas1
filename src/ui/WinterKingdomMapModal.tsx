import { useEffect } from 'react';
import { MapPin, Navigation, Store, X } from 'lucide-react';
import { STORY_STOPS } from '../config/christmasConfig';
import { useGameStore } from '../state/useGameStore';
import {
  CABIN_BRANCH,
  LAKE_BRANCH,
  MAIN_ROUTE,
  getWalkableHeight,
} from '../world/terrainMath';

// Map world coordinates (X in [-140..140], Z in [-190..145]) -> SVG [0..420] x [0..460]
function worldToMap(x: number, z: number): [number, number] {
  const sx = ((x + 140) / 280) * 380 + 20;
  const sy = ((z + 190) / 335) * 420 + 20;
  return [sx, sy];
}

function polylinePoints(pts: Array<[number, number]>): string {
  return pts.map(([x, z]) => worldToMap(x, z).join(',')).join(' ');
}

export function WinterKingdomMapModal() {
  const showMap = useGameStore((s) => s.showMap);
  const setShowMap = useGameStore((s) => s.setShowMap);
  const playerPosition = useGameStore((s) => s.playerPosition);
  const requestTeleport = useGameStore((s) => s.requestTeleport);
  const setAutoWalkTarget = useGameStore((s) => s.setAutoWalkTarget);
  const showToast = useGameStore((s) => s.showToast);

  useEffect(() => {
    if (!showMap) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowMap(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setShowMap, showMap]);

  if (!showMap) return null;

  const [px, pz] = worldToMap(playerPosition[0], playerPosition[2]);

  const handleFastTravel = (x: number, z: number, heading: number, label: string) => {
    const y = getWalkableHeight(x, z);
    requestTeleport([x, y, z], heading);
    setShowMap(false);
    showToast(`Traveled to ${label}`);
  };

  const handleWalkGuide = (x: number, z: number, label: string) => {
    setAutoWalkTarget([x, z]);
    setShowMap(false);
    showToast(`Walking toward ${label}`);
  };

  return (
    <div className="modal-backdrop" onClick={() => setShowMap(false)}>
      <div
        className="modal-card"
        style={{ maxWidth: '760px', padding: '24px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', letterSpacing: '0.16em', color: '#f5cd73', textTransform: 'uppercase' }}>
              Winter Kingdom Atlas
            </div>
            <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: '22px' }}>
              World Map & Fast Travel
            </h2>
          </div>
          <button className="btn-glass" onClick={() => setShowMap(false)} aria-label="Close map">
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '18px',
            alignItems: 'start',
          }}
        >
          {/* Interactive Top-Down Map */}
          <div
            style={{
              background: 'radial-gradient(circle at 50% 35%, #112645 0%, #071022 100%)',
              borderRadius: '16px',
              border: '1px solid rgba(255, 224, 150, 0.24)',
              padding: '10px',
            }}
          >
            <svg viewBox="0 0 420 460" style={{ width: '100%', height: 'auto', display: 'block' }}>
              {/* Pine Forest Subtle Shading */}
              <circle
                cx={worldToMap(-85, 15)[0]}
                cy={worldToMap(-85, 15)[1]}
                r="62"
                fill="rgba(34, 92, 68, 0.28)"
                stroke="rgba(104, 196, 150, 0.25)"
                strokeDasharray="4 4"
              />
              {/* Frozen Lake */}
              <ellipse
                cx={worldToMap(88, 48)[0]}
                cy={worldToMap(88, 48)[1]}
                rx="28"
                ry="22"
                fill="rgba(118, 212, 255, 0.35)"
                stroke="rgba(165, 232, 255, 0.7)"
                strokeWidth="1.5"
              />
              {/* Routes */}
              <polyline
                points={polylinePoints(MAIN_ROUTE)}
                fill="none"
                stroke="#f5cd73"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.65"
              />
              <polyline
                points={polylinePoints(LAKE_BRANCH)}
                fill="none"
                stroke="#85dbff"
                strokeWidth="2.2"
                strokeDasharray="5 4"
                strokeOpacity="0.7"
              />
              <polyline
                points={polylinePoints(CABIN_BRANCH)}
                fill="none"
                stroke="#ffb980"
                strokeWidth="2.2"
                strokeDasharray="5 4"
                strokeOpacity="0.7"
              />

              {/* Clickable Story Landmarks */}
              {STORY_STOPS.map((stop) => {
                const [sx, sy] = worldToMap(stop.position[0], stop.position[1]);
                return (
                  <g
                    key={stop.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleFastTravel(stop.position[0], stop.position[1], stop.heading, stop.title)}
                  >
                    <circle cx={sx} cy={sy} r="10" fill="rgba(245, 205, 115, 0.22)" stroke="#f5cd73" strokeWidth="1.5" />
                    <circle cx={sx} cy={sy} r="4" fill="#fff2cc" />
                    <text
                      x={sx}
                      y={sy - 14}
                      textAnchor="middle"
                      fill="#f5e9cf"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {stop.title}
                    </text>
                  </g>
                );
              })}

              {/* Starlight Market Plaza Clickable Pin */}
              <g
                style={{ cursor: 'pointer' }}
                onClick={() => handleFastTravel(101.2, 34.8, -2.2, 'Starlight Market Plaza')}
              >
                <rect
                  x={worldToMap(108, 26)[0] - 11}
                  y={worldToMap(108, 26)[1] - 11}
                  width="22"
                  height="22"
                  rx="6"
                  fill="rgba(255, 130, 175, 0.24)"
                  stroke="#ff9ec2"
                  strokeWidth="1.5"
                />
                <circle
                  cx={worldToMap(108, 26)[0]}
                  cy={worldToMap(108, 26)[1]}
                  r="4"
                  fill="#ffe599"
                />
                <text
                  x={worldToMap(108, 26)[0]}
                  y={worldToMap(108, 26)[1] - 15}
                  textAnchor="middle"
                  fill="#ffd2e4"
                  fontSize="9.5"
                  fontWeight="600"
                >
                  Market Plaza
                </text>
              </g>

              {/* Enchanted Forest label */}
              <text
                x={worldToMap(-85, 15)[0]}
                y={worldToMap(-85, 15)[1]}
                textAnchor="middle"
                fill="rgba(180, 236, 200, 0.8)"
                fontSize="10"
              >
                Enchanted Pine Forest
              </text>

              {/* Priiiii Live Position Pin */}
              <g transform={`translate(${px}, ${pz})`}>
                <circle r="11" fill="rgba(255, 110, 150, 0.28)" />
                <circle r="5.5" fill="#ff6b94" stroke="#ffffff" strokeWidth="2" />
              </g>
            </svg>
          </div>

          {/* Landmark List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {STORY_STOPS.map((stop) => (
              <div
                key={stop.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#fff3d6' }}>
                  {stop.title}
                </div>
                <div style={{ fontSize: '11px', opacity: 0.72, margin: '2px 0 8px' }}>
                  {stop.subtitle}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    className="btn-glass"
                    style={{ fontSize: '11px', padding: '5px 10px', flex: 1 }}
                    onClick={() => handleFastTravel(stop.position[0], stop.position[1], stop.heading, stop.title)}
                  >
                    <MapPin size={12} />
                    Teleport
                  </button>
                  <button
                    className="btn-glass"
                    style={{ fontSize: '11px', padding: '5px 10px', flex: 1 }}
                    onClick={() => handleWalkGuide(stop.position[0], stop.position[1], stop.title)}
                  >
                    <Navigation size={12} />
                    Walk
                  </button>
                </div>
              </div>
            ))}

            {/* Market Plaza Quick-Travel Card */}
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '12px',
                background: 'rgba(255, 145, 185, 0.08)',
                border: '1px solid rgba(255, 165, 200, 0.28)',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#ffe5ef', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Store size={13} color="#ff9ec2" />
                Starlight Market Plaza
              </div>
              <div style={{ fontSize: '11px', opacity: 0.78, margin: '2px 0 8px' }}>
                Festive stalls, Candy Match, Photo Slide & Gift Catch
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  className="btn-glass"
                  style={{ fontSize: '11px', padding: '5px 10px', flex: 1 }}
                  onClick={() => handleFastTravel(101.2, 34.8, -2.2, 'Starlight Market Plaza')}
                >
                  <MapPin size={12} />
                  Teleport
                </button>
                <button
                  className="btn-glass"
                  style={{ fontSize: '11px', padding: '5px 10px', flex: 1 }}
                  onClick={() => handleWalkGuide(101.2, 34.8, 'Starlight Market Plaza')}
                >
                  <Navigation size={12} />
                  Walk
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
