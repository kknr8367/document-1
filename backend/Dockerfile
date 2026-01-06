FROM node:18-alpine

WORKDIR /app

# Create config directory for GCP credentials
RUN mkdir -p /app/config /app/uploads

COPY package*.json ./

RUN npm install --production

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
