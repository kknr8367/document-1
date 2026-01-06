FROM nginx:alpine

# Install envsubst (comes with gettext package)
RUN apk add --no-cache gettext

# Copy admin dashboard files
COPY index.html /usr/share/nginx/html/index.html
COPY login.html /usr/share/nginx/html/login.html

# Copy nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Create startup script
RUN echo '#!/bin/sh' > /docker-entrypoint.sh && \
    echo 'if [ -n "$BACKEND_URL" ]; then' >> /docker-entrypoint.sh && \
    echo '  sed -i "s|http://localhost:5000/api|$BACKEND_URL/api|g" /usr/share/nginx/html/index.html' >> /docker-entrypoint.sh && \
    echo '  sed -i "s|http://localhost:5000/api|$BACKEND_URL/api|g" /usr/share/nginx/html/login.html' >> /docker-entrypoint.sh && \
    echo 'fi' >> /docker-entrypoint.sh && \
    echo 'nginx -g "daemon off;"' >> /docker-entrypoint.sh && \
    chmod +x /docker-entrypoint.sh

EXPOSE 8080

CMD ["/docker-entrypoint.sh"]
