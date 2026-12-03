FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
# Secretos (DATABASE_URL, FIREBASE_API_KEY, LINKEDIN_*) se inyectan en runtime
# desde Render / docker run -e: la imagen es pública y no debe contenerlos.
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD node -e "require('http').get('http://localhost:'+(process.env.PORT||3001)+'/api/health',r=>process.exit(r.statusCode===200?0:1))"

CMD ["node", "src/index.js"]
