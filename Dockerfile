# Launchpad — PocketBase + static UI in one small image.
FROM alpine:3.22

# Pinned PocketBase release + SHA-256 checksums (from the release's checksums.txt).
# To upgrade: change the version and both checksums, then read the PocketBase changelog.
ARG PB_VERSION=0.40.6
ARG PB_SHA256_AMD64=0e1f609158ed945f809f8a02ae012aa0427129c66ebb63c1aee76f2c0309373f
ARG PB_SHA256_ARM64=d22c66ceb67ca92b7d767f36d826e848a276bcfa3c197ead20bf87c42208984f
ARG TARGETARCH=amd64

RUN apk add --no-cache ca-certificates tzdata wget unzip \
 && case "$TARGETARCH" in \
      amd64) SUM="$PB_SHA256_AMD64" ;; \
      arm64) SUM="$PB_SHA256_ARM64" ;; \
      *) echo "Unsupported arch: $TARGETARCH" && exit 1 ;; \
    esac \
 && wget -q -O /tmp/pb.zip "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${TARGETARCH}.zip" \
 && echo "${SUM}  /tmp/pb.zip" | sha256sum -c - \
 && mkdir -p /pb \
 && unzip -q /tmp/pb.zip pocketbase -d /pb \
 && rm /tmp/pb.zip \
 && apk del wget unzip \
 && addgroup -S -g 568 launchpad && adduser -S -D -H -u 568 -G launchpad launchpad \
 && mkdir -p /pb_data && chown 568:568 /pb_data

COPY pb_public /pb/pb_public
COPY pb_migrations /pb/pb_migrations
COPY pb_hooks /pb/pb_hooks
COPY docker-entrypoint.sh /pb/docker-entrypoint.sh
RUN chmod 0755 /pb/pocketbase /pb/docker-entrypoint.sh

USER 568:568
VOLUME /pb_data
EXPOSE 8090

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8090/api/health || exit 1

ENTRYPOINT ["/pb/docker-entrypoint.sh"]
