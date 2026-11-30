// Local development server. On Vercel, api/index.js is used instead.
import app from './app.js';

const port = process.env.PORT || 5050;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
