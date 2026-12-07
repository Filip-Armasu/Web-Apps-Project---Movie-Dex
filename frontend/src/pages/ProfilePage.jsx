
import CollectorID from '../components/CollectorID';
import './ProfilePage.css';
import Navbar from '../components/Navbar';
import { useState } from 'react';
import ProfileEditPanel from '../components/ProfileEditPanel';

export default function ProfilePage({
  user,
  watchlist = [],
  collection = [],
  isLoadingMovies = false,
  onDiscover,
  onWatchlist,
  onCollection,
  onAdmin,
  onLogout,
  onProfileUpdated,
  onSessionExpired,
}) {
  const [isEditPanelOpen, setIsEditPanelOpen] = useState(false);

  if (!user) return null;

  const watchlistCount = watchlist.length;
  const watchedCount = collection.length;
  const totalCount = watchlistCount + watchedCount;

  const completionRate = totalCount
    ? Math.round((watchedCount / totalCount) * 100)
    : 0;

  const stats = [
    {
      number: totalCount,
      label: 'TOTAL MOVIES',
      description: 'Your cinematic universe',
      icon: '◈',
    },
    {
      number: watchlistCount,
      label: 'WATCHLIST',
      description: 'Waiting to be discovered',
      icon: '◇',
    },
    {
      number: watchedCount,
      label: 'WATCHED',
      description: 'Memories collected',
      icon: '✓',
    },
  ];

  return (
    <>
   <Navbar
  activePage="profile"
  user={user}
  onDiscover={onDiscover}
  onWatchlist={onWatchlist}
  onCollection={onCollection}
  onAdmin={onAdmin}
  onLogout={onLogout}
/>
    <main className="profile-page">

      <div className="profile-background-grid" />

      <div className="profile-container">

        {/* PAGE HEADER */}

        <header className="profile-header">
          <div className="profile-eyebrow">
            <span className="profile-status-dot" />
            MOVIEDEX / PERSONAL ARCHIVE
          </div>

          <h1>Collector <span>Identity</span></h1>

          <p>Every film is a part of your story.</p>
        </header>

        {/* IDENTITY AND STATISTICS */}

        <section className="profile-dashboard">

          <div className="profile-panel profile-identity-panel">

            <div className="profile-section-heading">
              <span>01 / IDENTITY</span>
              <span className="profile-section-tag">
                PERSONAL ID
              </span>
            </div>

            <div className="profile-id-stage">
              <CollectorID user={user} />
            </div>

            <div className="profile-identity-caption">
              <span className="profile-status-dot" />
              MOVIEDEX COLLECTOR
            </div>

          </div>

          <div className="profile-panel profile-statistics-panel">

            <div className="profile-section-heading">
              <span>02 / STATISTICS</span>
              <span className="profile-section-tag">
                COLLECTION DATA
              </span>
            </div>

            <h2>Your Cinematic Universe</h2>

            <div className="profile-stat-grid">
              {stats.map(stat => (
                <div
                  className="profile-stat-card"
                  key={stat.label}
                >
                  <span className="profile-stat-icon">
                    {stat.icon}
                  </span>

                  <strong className="profile-stat-number">
                    {isLoadingMovies
                      ? '—'
                      : String(stat.number).padStart(2, '0')}
                  </strong>

                  <span className="profile-stat-label">
                    {stat.label}
                  </span>

                  <span className="profile-stat-description">
                    {stat.description}
                  </span>
                </div>
              ))}
            </div>

            <div className="profile-progress-section">

              <div className="profile-progress-heading">
                <div>
                  <span>COLLECTION PROGRESS</span>
                  <p>Your movie journey</p>
                </div>

                <strong>
                  {isLoadingMovies ? '—' : `${completionRate}%`}
                </strong>
              </div>

              <div
                className="profile-progress-track"
                role="progressbar"
                aria-label="Watched movie percentage"
                aria-valuenow={
                  isLoadingMovies ? undefined : completionRate
                }
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="profile-progress-fill"
                  style={{
                    width: isLoadingMovies
                      ? '0%'
                      : `${completionRate}%`,
                  }}
                />
              </div>

              <div className="profile-progress-caption">
                {isLoadingMovies
                  ? 'Loading your collection...'
                  : `${watchedCount} of ${totalCount} saved movies watched`}
              </div>

            </div>

          </div>

        </section>

        {/* COLLECTION SHOWCASE */}

        <section className="profile-panel profile-showcase">

          <div className="profile-section-heading">
            <span>03 / PERSONAL COLLECTION</span>
            <span className="profile-section-tag">
              MOVIE ARCHIVE
            </span>
          </div>

          <h2>Memories in Frames</h2>

          <p className="profile-section-description">
            A glimpse into your cinematic journey.
          </p>

          {isLoadingMovies ? (
            <p className="profile-empty-message">
              Loading your collection...
            </p>
          ) : collection.length > 0 ? (
            <div className="profile-movie-grid">

              {collection.slice(0, 6).map(movie => (
                <article
                  className="profile-movie-card"
                  key={movie.id}
                >
                  <div className="profile-movie-poster">
                    <img
                      src={
                        movie.poster ||
                        movie.poster_url ||
                        '/posters/placeholder.svg'
                      }
                      alt={movie.title}
                      loading="lazy"
                      onError={event => {
                        const fallback = '/posters/placeholder.svg';

                        if (!event.currentTarget.src.endsWith(fallback)) {
                          event.currentTarget.src = fallback;
                        }
                      }}
                    />

                    <span className="profile-movie-badge">
                      COLLECTED
                    </span>
                  </div>

                  <h3>{movie.title}</h3>

                  <p>{movie.year || movie.release_year || ''}</p>
                </article>
              ))}

            </div>
          ) : (
            <div className="profile-empty-collection">
              <img
                src="/avatars/dexmon.png"
                alt="DEXMON mascot"
              />

              <h3>Your story is just beginning.</h3>

              <p>
                Discover movies and build your own cinematic universe.
              </p>

              {onDiscover && (
                <button
                  type="button"
                  className="profile-primary-button"
                  onClick={onDiscover}
                >
                  Discover Movies →
                </button>
              )}
            </div>
          )}

        </section>

        {/* ACCOUNT MANAGEMENT */}

        <section className="profile-panel profile-account-panel">

          <div className="profile-section-heading">
            <span>04 / ACCOUNT MANAGEMENT</span>
            <span className="profile-section-tag">
              IDENTITY SETTINGS
            </span>
          </div>

          <h2>Manage Your Identity</h2>

          <div className="profile-account-grid">

            <div className="profile-account-field">
              <span>USERNAME</span>
              <strong>{user.username}</strong>
            </div>

            <div className="profile-account-field">
              <span>EMAIL ADDRESS</span>
              <strong>{user.email}</strong>
            </div>

            <div className="profile-account-field">
              <span>ACCESS LEVEL</span>
              <strong>
                {user.role === 'admin'
                  ? 'Administrator'
                  : 'Collector'}
              </strong>
            </div>

          </div>

          <div className="profile-account-actions">

<button
  type="button"
  className="profile-primary-button"
  onClick={() => setIsEditPanelOpen(true)}
>
  Edit Identity
</button>

<button
  type="button"
  className="profile-secondary-button"
  onClick={() => setIsEditPanelOpen(true)}
>
  Change Avatar
</button>

</div>

</section>

<footer className="profile-footer">
MOVIEDEX © 2026 — YOUR CINEMATIC UNIVERSE
</footer>

</div>
</main>

{isEditPanelOpen && (
  <ProfileEditPanel
    user={user}
    onClose={() => setIsEditPanelOpen(false)}
    onProfileUpdated={onProfileUpdated}
    onSessionExpired={onSessionExpired}
  />
)}

</>
);
}