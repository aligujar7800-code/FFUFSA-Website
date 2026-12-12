const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

const noStoreStaticOpts = {
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, must-revalidate');
  },
};

app.use(express.json());

// Log all incoming requests
app.use((req, res, next) => {
  if (req.url !== '/debug-log-error') {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  }
  next();
});

// Endpoint for receiving client-side browser errors
app.post('/debug-log-error', (req, res) => {
  console.error(`\n!!! BROWSER ERROR RECIEVED !!!\nDate: ${new Date().toISOString()}\nMessage: ${req.body.message}\nFile: ${req.body.filename}\nLine: ${req.body.lineno}:${req.body.colno}\nStack:\n${req.body.stack}\n`);
  res.status(200).send('Logged');
});

// Redirect legacy project slugs on direct browser visits/refreshes
const LEGACY_WORK_REDIRECTS = {
  '/work/myworker-ai': '/work/ffufsa-ai',
  '/work/pulse-studio': '/work/storemind-ai',
  '/work/loftloom': '/work/3danimix',
};

const LEGACY_RSC_MAP = {
  '/work/myworker-ai': { file: path.join('work', 'ffufsa-ai.rsc'), from: 'ffufsa-ai', to: 'myworker-ai' },
  '/work/pulse-studio': { file: path.join('work', 'storemind-ai.rsc'), from: 'storemind-ai', to: 'pulse-studio' },
  '/work/loftloom': { file: path.join('work', '3danimix.rsc'), from: '3danimix', to: 'loftloom' },
};

app.get('/work/:slug', (req, res, next) => {
  if (!(req.query && req.query._rsc)) {
    const cleanPath = req.path.replace(/\/+$/, '');
    const target = LEGACY_WORK_REDIRECTS[cleanPath];
    if (target) {
      return res.redirect(302, target);
    }
    res.setHeader('Cache-Control', 'no-store, must-revalidate');
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  next();
});

// Intercept Next.js RSC requests and serve local static RSC payloads
app.use((req, res, next) => {
  if (req.query && req.query._rsc) {
    const rscParam = req.query._rsc;
    const cleanPath = req.path.replace(/\/$/, ""); // remove trailing slash

    // Set headers Next.js expects for RSC response
    res.setHeader('Content-Type', 'text/x-component');
    res.setHeader('Cache-Control', 'no-store, must-revalidate');

    const legacy = LEGACY_RSC_MAP[cleanPath];
    if (legacy) {
      const legacyPath = path.join(__dirname, 'rsc', legacy.file);
      return fs.readFile(legacyPath, 'utf8', (readErr, data) => {
        if (readErr) {
          console.error(`[RSC Error] Legacy RSC read failed for ${req.url}: ${readErr.message}`);
          return res.status(404).send('RSC Not Found');
        }
        const patched = data.replace(
          `["slug","${legacy.from}","d",null]`,
          `["slug","${legacy.to}","d",null]`
        );
        console.log(`[RSC Success] Served legacy-mapped RSC for URL: ${req.url}`);
        return res.send(patched);
      });
    }

    let rscFile = '';
    if (cleanPath === '' || cleanPath === '/') {
      if (rscParam === '1pn8p') rscFile = 'home_1pn8p.rsc';
      else if (rscParam === 'nn07o') rscFile = 'home_nn07o.rsc';
      else if (rscParam === 'ivliq') rscFile = 'home_ivliq.rsc';
      else rscFile = 'home_1pn8p.rsc'; // default home fallback
    } else {
      // Remove leading slash for matching filename
      const pageName = cleanPath.substring(1);
      rscFile = `${pageName}.rsc`;
    }

    const rscPath = path.join(__dirname, 'rsc', rscFile);

    res.sendFile(rscPath, (err) => {
      if (err) {
        console.error(`[RSC Error] Failed to serve RSC file for path ${req.url}: ${err.message}`);
        // Fall back to sending default home RSC
        const fallbackPath = path.join(__dirname, 'rsc', 'home_1pn8p.rsc');
        res.sendFile(fallbackPath, (fallbackErr) => {
          if (fallbackErr) {
            res.status(404).send('RSC Not Found');
          }
        });
      } else {
        console.log(`[RSC Success] Served RSC: ${rscFile} for URL: ${req.url}`);
      }
    });
    return;
  }
  next();
});

// Serve static files from their respective directories
app.use('/css', express.static(path.join(__dirname, 'css'), noStoreStaticOpts));
app.use('/fonts', express.static(path.join(__dirname, 'fonts')));
app.use('/images', express.static(path.join(__dirname, 'images'), noStoreStaticOpts));
app.use('/js', express.static(path.join(__dirname, 'js'), noStoreStaticOpts));
app.use('/media', express.static(path.join(__dirname, 'media')));
app.use('/audio', express.static(path.join(__dirname, 'audio')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));

// Handle Next.js compiled path fallbacks
app.get('/_next/static/chunks/:name.css', (req, res) => {
  const cssName = decodeURIComponent(req.params.name);
  res.setHeader('Cache-Control', 'no-store, must-revalidate');
  res.sendFile(path.join(__dirname, 'css', `${cssName}.css`), (err) => {
    if (err) {
      console.error(`[CSS Serve Error] path: ${req.path}, error: ${err.message}`);
      res.status(404).send('Not Found');
    }
  });
});
app.use('/_next/static/chunks', express.static(path.join(__dirname, 'js'), noStoreStaticOpts));
app.use('/_next/static/media', express.static(path.join(__dirname, 'fonts')));
app.use('/_next/static/fonts', express.static(path.join(__dirname, 'fonts')));

// Rewrite video folder paths to serve from media folder
app.get('/video/team/:name', (req, res) => {
  res.sendFile(path.join(__dirname, 'media', req.params.name));
});
app.get('/video/:name', (req, res) => {
  res.sendFile(path.join(__dirname, 'media', req.params.name));
});

// If a request is for root or subpaths (like /work, /about), we serve index.html.
// For any requests that look like files (having extensions like .js, .css, .webp), we return 404.
app.get('*', (req, res) => {
  const ext = path.extname(req.path);
  if (ext) {
    console.error(`[404] File not found: ${req.path}`);
    return res.status(404).send('Not Found');
  }
  res.setHeader('Cache-Control', 'no-store, must-revalidate');
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
