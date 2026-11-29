# NYAYASETU PRODUCTION DEPLOYMENT GUIDE

The NyayaSetu architecture is engineered as a zero-external-dependency, low-latency Node.js systems application. It boots up in under 50 ms and requires zero runtime compilation or heavy Python/PyTorch container layers.

---

## 1. Quick Verification Before Deployment
Run the automated test and integration suite to verify 0 errors:
```bash
npm test
```
Run the empirical 100-query benchmark harness:
```bash
npm run benchmark
```

---

## 2. Option A: Instant Deployment on Vercel (Recommended)
NyayaSetu is pre-configured with `vercel.json` rewrites and an `/api/index.js` serverless handler.

### Step 1: Install Vercel CLI (if not already installed)
```bash
npm i -g vercel
```

### Step 2: Login & Deploy Directly
```bash
cd C:\Users\ACER\.gemini\antigravity\scratch\nyayasetu
vercel
```
When prompted:
- **Set up and deploy?** `Y`
- **Which scope?** [Select your account]
- **Link to existing project?** `N`
- **Project name?** `nyayasetu`
- **Directory located?** `./`
- **Want to modify settings?** `N`

### Step 3: Production Release
```bash
vercel --prod
```
The terminal will output your live URL: `https://nyayasetu.vercel.app`.

---

## 3. Option B: Deployment on Render (Docker / Node Native)
NyayaSetu includes a lightweight, secure `Dockerfile` (<150MB Alpine image).

### Deploy via Render Dashboard:
1. Push the `nyayasetu` directory to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "feat: initial commit of NyayaSetu BNS statutory engine"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/nyayasetu.git
   git push -u origin main
   ```
2. In Render (`dashboard.render.com`), click **New +** &rarr; **Web Service**.
3. Select your repository.
4. Set:
   - **Environment:** `Docker` (or `Node`)
   - **Build Command:** *(Leave empty if Docker, or `npm test`)*
   - **Start Command:** `npm start`
   - **Plan:** Free
5. Click **Create Web Service**.

---

## 4. Option C: Deployment on Railway
Using the Railway CLI:
```bash
npm i -g @railway/cli
railway login
railway init
railway up
```
Railway automatically detects `server.js` and `package.json` and spins up the instance immediately.

---

## 5. Option D: Deployment on Hugging Face Spaces
1. Create a new Space on [huggingface.co/spaces](https://huggingface.co/spaces) with **Docker** Space SDK.
2. Clone your Space repo:
   ```bash
   git clone https://huggingface.co/spaces/<YOUR_USERNAME>/nyayasetu
   ```
3. Copy all project files into that folder and push:
   ```bash
   git add .
   git commit -m "deploy: NyayaSetu BNS CRI engine"
   git push
   ```
Hugging Face will build the Docker container and serve the UI publicly at `https://<YOUR_USERNAME>-nyayasetu.hf.space`.

---

## 6. Local Production Run
To start the production server locally on port 3000:
```bash
npm start
```
Access the application in your browser at:
`http://localhost:3000`
