import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import { getMovies } from '../api/movieApi';
import './AdminDashboard.css';

const PLACEHOLDER = '/posters/placeholder.svg';

function AdminDashboard({
  user,
  onDiscover,
  onWatchlist,
  onCollection,
  onProfile,
  onAdmin,
  onLogout,
  onSessionExpired,
}) {
  const [movies, setMovies] = useState([]);
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const isAdmin = user?.role === 'admin';

  // Load the global movie catalog
  useEffect(() => {
    if (!isAdmin) return;

    const controller = new AbortController();

    async function loadMovies() {
      setIsLoading(true);
      setError('');

      try {
        const data = await getMovies({
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setMovies(data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        if (err.status === 401) {
          onSessionExpired?.();
          return;
        }

        setError(
          err.message || 'Unable to load the movie catalog.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadMovies();

    return () => controller.abort();
  }, [isAdmin, reloadKey, onSessionExpired]);

  // Extract unique genres from the database
  const genres = [
    ...new Set(
      movies.flatMap(movie =>
        (movie.genre || '')
          .split('/')
          .map(value => value.trim())
          .filter(Boolean)
      )
    ),
  ].sort((a, b) => a.localeCompare(b));

  // Search and filter the loaded catalog
  const filteredMovies = movies.filter(movie => {
    const matchesSearch = movie.title
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const movieGenres = (movie.genre || '')
      .split('/')
      .map(value => value.trim().toLowerCase());

    const matchesGenre =
      genre === 'All' ||
      movieGenres.includes(genre.toLowerCase());

    return matchesSearch && matchesGenre;
  });

  // Client-side access protection
  if (!isAdmin) {
    return (
      <main className="admin-access-denied">
        <h1>Access Denied</h1>
        <p>Administrator privileges are required.</p>

        <button onClick={onDiscover}>
          Return to Discover
        </button>
      </main>
    );
  }

  return (
    <div className="admin-shell">

      <Navbar
        activePage="admin"
        user={user}
        onDiscover={onDiscover}
        onWatchlist={onWatchlist}
        onCollection={onCollection}
        onProfile={onProfile}
        onAdmin={onAdmin}
        onLogout={onLogout}
      />

      <main className="admin-page">

        <div className="admin-background-grid" />
        <div className="admin-aurora admin-aurora--purple" />
        <div className="admin-aurora admin-aurora--blue" />

        <div className="admin-container">

          {/* ADMIN HERO */}

          <section className="admin-hero">

            <div className="admin-corner admin-corner--tl" />
            <div className="admin-corner admin-corner--tr" />
            <div className="admin-corner admin-corner--bl" />
            <div className="admin-corner admin-corner--br" />

            <div className="admin-hero-content">

              <div className="admin-eyebrow">
                <span className="admin-status-dot" />
                MOVIEDEX / ADMINISTRATION
              </div>

              <h1>
                Admin
                <span> Dashboard</span>
              </h1>

              <p className="admin-hero-description">
                Control the cinematic universe.
              </p>

              <p className="admin-welcome">
                Welcome, {user.username}.
              </p>

              <div className="admin-clearance">
                <span className="admin-status-dot" />
                ACCESS GRANTED
                <span className="admin-clearance-divider" />
                ADMINISTRATOR
              </div>

            </div>

            {/* HOLOGRAPHIC EMBLEM */}

            <div
              className="admin-hologram"
              aria-hidden="true"
            >
              <div className="admin-hologram-glow" />

              <div className="admin-ring admin-ring--outer" />
              <div className="admin-ring admin-ring--middle" />
              <div className="admin-ring admin-ring--inner" />

              <div className="admin-orbit admin-orbit--one">
                <span />
              </div>

              <div className="admin-orbit admin-orbit--two">
                <span />
              </div>

              <div className="admin-emblem">

                <svg
                  viewBox="0 0 100 110"
                  fill="none"
                >
                  <path
                    d="M50 5 L91 22 L85 70 L50 103 L15 70 L9 22 Z"
                    fill="rgba(129, 70, 255, 0.18)"
                    stroke="currentColor"
                    strokeWidth="2"
                  />

                  <path
                    d="M50 15 L80 28 L75 64 L50 89 L25 64 L20 28 Z"
                    stroke="currentColor"
                    strokeWidth="0.8"
                    opacity="0.5"
                  />

                  <path
                    d="M27 43 L39 53 L50 33 L61 53 L73 43 L67 69 L33 69 Z"
                    fill="currentColor"
                  />

                  <path
                    d="M34 76 H66"
                    stroke="currentColor"
                    strokeWidth="3"
                  />
                </svg>

              </div>

              <div className="admin-hologram-label">
                ADMINISTRATOR
              </div>

            </div>

            <div className="admin-hero-scan" />

          </section>

          {/* DATABASE STATISTICS */}

          <section className="admin-stats">

            <article className="admin-stat">
              <div className="admin-stat-top">
                <span>GLOBAL CATALOG</span>
                <span>01</span>
              </div>

              <strong>
                {isLoading
                  ? '---'
                  : error
                    ? '—'
                    : String(movies.length).padStart(3, '0')}
              </strong>

              <p>Total Movies</p>
              <div className="admin-stat-line" />
            </article>

            <article className="admin-stat">
              <div className="admin-stat-top">
                <span>CLASSIFICATION</span>
                <span>02</span>
              </div>

              <strong>
                {isLoading
                  ? '---'
                  : error
                    ? '—'
                    : String(genres.length).padStart(3, '0')}
              </strong>

              <p>Movie Genres</p>
              <div className="admin-stat-line" />
            </article>

            <article className="admin-stat admin-stat--authority">
              <div className="admin-stat-top">
                <span>AUTHORIZATION</span>
                <span>03</span>
              </div>

              <strong>ADMIN</strong>

              <p>Access Level</p>
              <div className="admin-stat-line" />
            </article>

          </section>

          {/* MOVIE MANAGEMENT */}

          <section className="admin-management">

            <div className="admin-management-header">

              <div>
                <div className="admin-section-label">
                  01 / GLOBAL DATABASE
                </div>

                <h2>Movie Management</h2>

                <p>
                  Manage the MovieDex global movie catalog.
                </p>
              </div>

              <button
                type="button"
                className="admin-add-button"
                disabled
                title="Movie creation will be connected next."
              >
                <span>+</span>
                Add Movie
              </button>

            </div>

            {/* SEARCH AND FILTER */}

            <div className="admin-toolbar">

              <div className="admin-search">

                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="10.5"
                    cy="10.5"
                    r="6.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M16 16 L21 21"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>

                <input
                  type="search"
                  aria-label="Search movies"
                  placeholder="Search the movie database..."
                  value={search}
                  onChange={event =>
                    setSearch(event.target.value)
                  }
                />

              </div>

              <select
                className="admin-genre-select"
                aria-label="Filter by genre"
                value={genre}
                onChange={event =>
                  setGenre(event.target.value)
                }
              >
                <option value="All">All Genres</option>

                {genres.map(value => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>

            </div>

            {/* RESULTS */}

            {isLoading ? (

              <div
                className="admin-feedback"
                role="status"
              >
                <div className="admin-loader" />
                Synchronizing movie database...
              </div>

            ) : error ? (

              <div
                className="admin-feedback admin-feedback--error"
                role="alert"
              >
                <p>{error}</p>

                <button
                  onClick={() =>
                    setReloadKey(value => value + 1)
                  }
                >
                  Retry Connection
                </button>
              </div>

            ) : (

              <>
                <div className="admin-results">
                  Showing {filteredMovies.length} of{' '}
                  {movies.length} movies
                </div>

                <div className="admin-table-wrapper">

                  <table className="admin-table">

                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Movie</th>
                        <th>Year</th>
                        <th>Genre</th>
                        <th>Director</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>

                      {filteredMovies.map((movie, index) => (
                        <tr
                          key={movie.id}
                          style={{
                            '--row-delay':
                              `${Math.min(index, 12) * 35}ms`,
                          }}
                        >
                          <td className="admin-movie-id">
                            #{movie.number}
                          </td>

                          <td>
                            <div className="admin-movie-info">

                              <img
                                src={movie.poster || PLACEHOLDER}
                                alt=""
                                loading="lazy"
                                onError={event => {
                                  if (
                                    !event.currentTarget.src
                                      .endsWith(PLACEHOLDER)
                                  ) {
                                    event.currentTarget.src =
                                      PLACEHOLDER;
                                  }
                                }}
                              />

                              <strong>{movie.title}</strong>

                            </div>
                          </td>

                          <td>{movie.year || '—'}</td>

                          <td>
                            <span className="admin-genre-tag">
                              {movie.genre || 'Unclassified'}
                            </span>
                          </td>

                          <td>{movie.director || '—'}</td>

                          <td>
                            <div className="admin-row-actions">

                              <button
                                type="button"
                                className="admin-edit-button"
                                disabled
                                aria-label={`Edit ${movie.title}`}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className="admin-delete-button"
                                disabled
                                aria-label={`Delete ${movie.title}`}
                              >
                                Delete
                              </button>

                            </div>
                          </td>
                        </tr>
                      ))}

                    </tbody>

                  </table>

                </div>

                {filteredMovies.length === 0 && (
                  <div className="admin-feedback">
                    No movies match your search.
                  </div>
                )}
              </>

            )}

          </section>

          <footer className="admin-footer">
            MOVIEDEX / ADMINISTRATION DIVISION
          </footer>

        </div>

      </main>

    </div>
  );
}

export default AdminDashboard;
