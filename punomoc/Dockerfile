FROM node:22-alpine
WORKDIR /app
COPY server.js package.json ./
COPY public ./public
ENV NODE_ENV=production PUNOMOC_DB=/data/punomoc.db
RUN mkdir -p /data
EXPOSE 4520
CMD ["node", "--no-warnings", "server.js"]
