import { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import MovieEditorPanel from '../components/MovieEditorPanel';
import MovieDeleteDialog from '../components/MovieDeleteDialog';
import { getMovies, createMovie, updateMovie, deleteMovie } from '../api/movieApi';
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
  onCatalogChanged,
}) {
  const [movies, setMovies] = useState([]);
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Movie editor panel state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState(null);
  const [deletingMovie, setDeletingMovie] = useState(null);
  const [notification, setNotification] = useState(null);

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

  // Automatically dismiss success notifications
  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => {
      setNotification(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [notification]);

  // Create a movie using the existing backend API
  async function handleCreateMovie(payload) {
    if (!isAdmin) {
      throw new Error('Administrator privileges are required.');
    }

    try {
      const createdMovie = await createMovie(payload);

      setMovies(previous => [
        ...previous.filter(movie => movie.id !== createdMovie.id),
        createdMovie,
      ]);

      closeMovieEditor();

      setNotification({
        title: 'Movie successfully forged!',
        message: createdMovie.title + ' has been added to the catalog.',
      });

      onCatalogChanged?.();
      setReloadKey(value => value + 1);
    } catch (err) {
      if (err.status === 401) {
        onSessionExpired?.();
        return;
      }

      if (err.status === 403) {
        throw new Error('Administrator privileges are required.');
      }

      throw err;
    }
  }

  // Open the editor in creation mode
  function openCreateEditor() {
    setEditingMovie(null);
    setIsEditorOpen(true);
  }

  // Open the editor with existing movie data
  function openEditEditor(movie) {
    setEditingMovie(movie);
    setIsEditorOpen(true);
  }

  // Close and reset the editor
  function closeMovieEditor() {
    setIsEditorOpen(false);
    setEditingMovie(null);
  }

  // Update an existing movie
  async function handleUpdateMovie(payload) {
    if (!isAdmin) {
      throw new Error('Administrator privileges are required.');
    }

    if (!editingMovie) {
      throw new Error('No movie selected.');
    }

    try {
      const updatedMovie = await updateMovie(
        editingMovie.id,
        payload
      );

      setMovies(previous =>
        previous.map(movie =>
          movie.id === updatedMovie.id
            ? updatedMovie
            : movie
        )
      );

      closeMovieEditor();

      setNotification({
        title: 'Movie successfully reforged!',
        message: updatedMovie.title + ' has been updated.',
      });

      onCatalogChanged?.();
      setReloadKey(value => value + 1);

    } catch (err) {
      if (err.status === 401) {
        onSessionExpired?.();
        return;
      }

      if (err.status === 403) {
        throw new Error('Administrator privileges are required.');
      }

      if (err.status === 404) {
        throw new Error('This movie no longer exists in the catalog.');
      }

      throw err;
    }
  }

  // Close the deletion confirmation
  const closeDeleteDialog = useCallback(() => {
    setDeletingMovie(null);
  }, []);

  // Permanently delete a movie
  async function handleDeleteMovie(movie) {
    if (!isAdmin) {
      throw new Error('Administrator privileges are required.');
    }

    try {
      await deleteMovie(movie.id);

      setMovies(previous =>
        previous.filter(item => item.id !== movie.id)
      );

      setGenre('All');
      closeDeleteDialog();

      setNotification({
        title: 'Movie successfully erased!',
        message: movie.title + ' has been removed from the catalog.',
      });

      onCatalogChanged?.();
      setReloadKey(value => value + 1);

    } catch (err) {
      if (err.status === 401) {
        onSessionExpired?.();
        return;
      }

      if (err.status === 403) {
        throw new Error('Administrator privileges are required.');
      }

      if (err.status === 404) {
        throw new Error('This movie no longer exists in the catalog.');
      }

      throw err;
    }
  }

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
                disabled={isLoading || Boolean(error)}
                onClick={openCreateEditor}
                aria-haspopup="dialog"
                aria-expanded={isEditorOpen}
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
                                disabled={isLoading || Boolean(error)}
                                onClick={() => openEditEditor(movie)}
                                aria-label={`Edit ${movie.title}`}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className="admin-delete-button"
                                disabled={isLoading || Boolean(error)}
                                onClick={() => setDeletingMovie(movie)}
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

      {/* Operation notification */}
      {notification && (
        <div
          className="admin-notification"
          role="status"
        >
          <div
            className="admin-notification-icon"
            aria-hidden="true"
          >
            ✓
          </div>

          <div className="admin-notification-content">
            <small>DATABASE UPDATED</small>
            <strong>{notification.title}</strong>
            <p>{notification.message}</p>
          </div>

          <button
            type="butn"
            aria-label="Dismiss notification"
            onClick={() => setNotification(null)}
          >
            ×
          </button>

          <div
            className="admin-notification-progress"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Movie deletion confirmation */}
      {deletingMovie && (
        <MovieDeleteDialog
          key={deletingMovie.id}
          movie={deletingMovie}
          onClose={closeDeleteDialog}
          onConfirm={handleDeleteMovie}
        />
      )}

      {/* Movie creation editor */}
      {isEditorOpen && (
        <MovieEditorPanel
          key={editingMovie?.id ?? 'new'}
          movie={editingMovie}
          onClose={closeMovieEditor}
          onSubmit={
            editingMovie
              ? handleUpdateMovie
              : handleCreateMovie
          }
        />
      )}

    </div>
  );
}

export default AdminDashboard;
