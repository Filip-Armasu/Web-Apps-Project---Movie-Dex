
import MovieDexLogo from './MovieDexLogo'
import './Navbar.css'

const DEFAULT_AVATAR = '/avatars/dexmon.png'

function Navbar({
  activePage = 'home',
  user,
  onDiscover,
  onWatchlist,
  onCollection,
  onProfile,
  onAdmin,
  onLogout,
}) {
  const avatarUrl = user?.avatar || DEFAULT_AVATAR

  return (
    <header className="home__header">
      <div className="home__nav">

        <div className="home__brand">
          <MovieDexLogo size="lg" />
        </div>

        <nav className="home__menu" aria-label="Main navigation">

          <button
            type="button"
            className={`home__menu-item ${
              activePage === 'home' ? 'home__menu-item--active' : ''
            }`}
            onClick={onDiscover}
            aria-current={activePage === 'home' ? 'page' : undefined}
          >
            Discover
          </button>

          <button
            type="button"
            className={`home__menu-item ${
              activePage === 'watchlist' ? 'home__menu-item--active' : ''
            }`}
            onClick={onWatchlist}
            aria-current={activePage === 'watchlist' ? 'page' : undefined}
          >
            Watchlist
          </button>

          <button
            type="button"
            className={`home__menu-item ${
              activePage === 'collection' ? 'home__menu-item--active' : ''
            }`}
            onClick={onCollection}
            aria-current={activePage === 'collection' ? 'page' : undefined}
          >
            Collection
          </button>

          {user?.role === 'admin' && (
  <button
    type="button"
    className={`home__menu-item home__admin-menu ${
      activePage === 'admin'
        ? 'home__admin-menu--active'
        : ''
    }`}
    onClick={onAdmin}
    aria-current={
      activePage === 'admin' ? 'page' : undefined
    }
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 2 L21 6 L19 16 L12 22 L5 16 L3 6 Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />

      <path
        d="M7 9 L10 12 L12 7 L14 12 L17 9 L16 15 H8 Z"
        fill="currentColor"
      />
    </svg>

    <span>Admin Dashboard</span>
  </button>
)}
        </nav>

        <div className="home__profile">

          <button
            type="button"
            className={`home__identity-button ${
              activePage === 'profile'
                ? 'home__identity-button--active'
                : ''
            }`}
            onClick={onProfile}
            aria-label="My Profile"
            aria-current={
              activePage === 'profile' ? 'page' : undefined
            }
          >
            <div className="home__identity-avatar">
              <img
                src={avatarUrl}
                alt=""
                onError={event => {
                  if (!event.currentTarget.src.endsWith(DEFAULT_AVATAR)) {
                    event.currentTarget.src = DEFAULT_AVATAR
                  }
                }}
              />
            </div>

            <div className="home__identity-text">
              <span className="home__identity-label">
                {user?.role === 'admin'
                  ? 'ADMINISTRATOR'
                  : 'COLLECTOR'}
              </span>

              <strong>
                {user?.username || 'My Profile'}
              </strong>
            </div>

            <span className="home__identity-arrow">
              ›
            </span>
          </button>

          <button
            type="button"
            className="home__logout-btn"
            onClick={onLogout}
          >
            Logout
          </button>

        </div>

      </div>
    </header>
  )
}

export default Navbar
