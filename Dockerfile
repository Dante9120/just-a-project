FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Copy application files (zero external npm dependencies required)
COPY package.json ./
COPY server.js ./
COPY api ./api
COPY src ./src
COPY public ./public

EXPOSE 3000

# Run with memory constraint ceiling (30MB working set)
CMD ["node", "--max-old-space-size=64", "server.js"]
