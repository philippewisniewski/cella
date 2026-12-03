-- Build the database: rm -f cella.db && sqlite3 cella.db ".read build.sql"
.bail on
.read schema.sql
.read seed.sql
