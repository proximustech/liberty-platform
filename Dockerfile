# Build with: docker build -t lp .
# Create container with:
#    
# docker run \
# --name lp \
# -p 8000:8000 \
# -e 'APP_KEYS="some log string for cookies management"' \
# -e 'AUTHENTICATOR_USER_PASSWORD_PLUGIN_MONGO_URI=mongodb://admin:admin@127.0.0.1:27017/' \
# -e 'CASBIN_MONGO_URI=mongodb://admin:admin@127.0.0.1:27017/' \
# --rm --network=host lp

FROM node:alpine
WORKDIR /app
#RUN apt update
COPY package.json package-lock.json ./
RUN npm ci
COPY ./ /app/
# Bootstrap the administrator role/user (idempotent) before starting the app
CMD ["sh","-c","npm run bootstrap && exec npm start"]
