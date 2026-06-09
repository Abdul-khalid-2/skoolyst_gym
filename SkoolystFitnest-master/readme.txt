To setup docker images

1. docker-compose up
2. docker-compose -f docker-compose-kafka.yml up -d

Make sure to have typescript

1. npm install -g yarn
2. yarn global add cpx
3. yarn global add typescript

Run Scripts (Use Git Bash) (No longer needed)

chmod +x initdb-postgis.sh
chmod +x docker-entrypoint-initdb.d/
chmod +x docker-entrypoint-initdb.d/create_databases.sh