
import { useState } from 'react';
import './CollectorID.css';

const DEFAULT_AVATAR = '/avatars/dexmon.png';

export default function CollectorID({ user }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const handlePointerMove = (event) => {
    if (event.pointerType === 'touch') return;
  
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
  
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
  
    const rotateX = (0.5 - y) * 16;
    const rotateY = (x - 0.5) * 20;
  
    card.style.setProperty('--tilt-x', `${rotateX}deg`);
    card.style.setProperty('--tilt-y', `${rotateY}deg`);
    card.style.setProperty('--light-x', `${x * 100}%`);
    card.style.setProperty('--light-y', `${y * 100}%`);
  };
  
  const handlePointerLeave = (event) => {
    const card = event.currentTarget;
  
    card.style.setProperty('--tilt-x', '0deg');
    card.style.setProperty('--tilt-y', '0deg');
    card.style.setProperty('--light-x', '50%');
    card.style.setProperty('--light-y', '50%');
  };


  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const collectorId = `MDX-${String(user.id).padStart(4, '0')}`;
  const avatarUrl = user.avatar || DEFAULT_AVATAR;

  return (
    <div className={`collector-id ${isAdmin ? 'collector-admin' : ''}`}>
      <button
        type="button"
        className={`collector-card ${isFlipped ? 'is-flipped' : ''}`}
        onClick={() => setIsFlipped(prev => !prev)}
        onPointerMove={handlePointerMove}
onPointerLeave={handlePointerLeave}
onPointerCancel={handlePointerLeave}
        aria-label={isFlipped ? 'Show front of collector ID' : 'Show back of collector ID'}
      >
        <div className="collector-card-inner">

          {/* FRONT SIDE */}
          <div
            className="collector-card-face collector-card-front"
            aria-hidden={isFlipped}
          >
            <div className="collector-hologram" />

            <div className="collector-card-header">
              <div>
                <div className="collector-brand">
                  MOVIE<span>DEX</span>
                </div>
                <div className="collector-subtitle">
                  OFFICIAL COLLECTOR IDENTITY
                </div>
              </div>

              <div className="collector-chip">
                <span />
                <span />
                <span />
              </div>
            </div>

            <div className="collector-card-body">
              <div className="collector-avatar-frame">
                <img
                  src={avatarUrl}
                  alt="Collector avatar"
                  onError={event => {
                    if (!event.currentTarget.src.endsWith(DEFAULT_AVATAR)) {
                      event.currentTarget.src = DEFAULT_AVATAR;
                    }
                  }}
                />
                <div className="collector-scan-line" />
                <div className="collector-avatar-label">
                  IDENTITY
                </div>
              </div>

              <div className="collector-information">
                <div className="collector-field-label">
                  COLLECTOR NAME
                </div>

                <div className="collector-username">
                  {user.username}
                </div>

                <div className="collector-email">
                  {user.email}
                </div>

                <div className="collector-role">
                  <span className="collector-role-dot" />
                  {isAdmin ? 'ADMINISTRATOR' : 'COLLECTOR'}
                </div>
              </div>
            </div>

            <div className="collector-card-footer">
              <div>
                <div className="collector-field-label">
                  IDENTIFICATION NUMBER
                </div>
                <div className="collector-number">
                  {collectorId}
                </div>
              </div>

              <div className="collector-barcode" aria-hidden="true">
                {Array.from({ length: 36 }, (_, index) => (
                  <span
                    key={index}
                    style={{
                      width: `${index % 3 === 0 ? 3 : 1}px`
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* BACK SIDE */}
          <div
            className="collector-card-face collector-card-back"
            aria-hidden={!isFlipped}
          >
            <div className="collector-hologram" />

            <div className="collector-magnetic-strip">
              MOVIEDEX / PERSONAL ARCHIVE
            </div>

            <div className="collector-back-content">
              <div className="collector-field-label">
                COLLECTOR INFORMATION
              </div>

              <div className="collector-back-row">
                <span>Username</span>
                <strong>{user.username}</strong>
              </div>

              <div className="collector-back-row">
                <span>Collector ID</span>
                <strong>{collectorId}</strong>
              </div>

              <div className="collector-back-row">
                <span>Access Level</span>
                <strong>{isAdmin ? 'ADMIN' : 'USER'}</strong>
              </div>

              <div className="collector-back-message">
                EVERY FILM IS A PART OF YOUR STORY.
              </div>
            </div>
          </div>

        </div>
      </button>

      <div className="collector-flip-hint">
        ↻ CLICK CARD TO {isFlipped ? 'VIEW FRONT' : 'FLIP'}
      </div>
    </div>
  );
}
