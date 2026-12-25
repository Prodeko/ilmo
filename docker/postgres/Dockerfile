FROM postgres:18

RUN apt-get update && \
    apt-get install -y --no-install-recommends "postgresql-${PG_MAJOR}-wal2json" && \
    rm -rf /var/lib/apt/lists/*

# initdb copies this sample into every new data directory. Postgres refuses to
# load an output plugin that output_plugin_libraries doesn't list, and setting
# it replaces the default list.
RUN { \
      echo "wal_level = logical"; \
      echo "output_plugin_libraries = 'pgoutput, test_decoding, wal2json'"; \
    } >> /usr/share/postgresql/postgresql.conf.sample
