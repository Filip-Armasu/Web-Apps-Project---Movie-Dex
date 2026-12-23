const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Serve uploaded assets (including /uploads/posters/...)
app.use(
  '/uploads',
  express.static(path.join(process.cwd(), 'uploads'), {
    maxAge: '7d',
    dotfiles: 'ignore',
  })
);

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// Import and mount authentication routes
const { router: authRouter } = require('./routes/auth');
app.use('/api', authRouter);

const moviesRouter = require('./routes/movies');
app.use('/api/movies', moviesRouter);

const reviewsRouter = require('./routes/reviews');
app.use('/api/reviews', reviewsRouter);

const watchlistRouter = require('./routes/watchlist');
app.use('/api/watchlist', watchlistRouter);

const uploadsRouter = require('./routes/uploads');
app.use('/api/uploads', uploadsRouter);

const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendDist));

// SPA fallback for client-side routes (only non-API, non-upload GETs without file extensions)
app.get(/^(?!\/(api|uploads)\b)[^.]*$/, (req, res) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

// Fallback error handler (catches any uncaught upload/middleware errors)
app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Poster must be 5 MB or smaller.' });
  }
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});